// biome-ignore-all lint/suspicious/noTemplateCurlyInString: Railway resolves these references at deployment.
import { readFileSync } from "node:fs";
import { github, image, project, redis, service, volume } from "railway/iac";

const apiImage =
  "ghcr.io/lunarisapp/lunaris-api@sha256:fc5f683a86ea7741e9ff2f8098eeb98c1ba35fb948be87094968086fafd9c679";
const postgresImage =
  "postgres:18@sha256:3a4264520e121176619f54ff867d12774bc81e95e7b84db58d63bccdb6144b81";
const powerSyncImage =
  "journeyapps/powersync-service:1.29.1@sha256:4c6c2c4312e7339206dfbc5cc385ae2a6e29e2908fa0b2a2d669f07f3c959635";
const secret = { generator: 'secret(64, "0123456789abcdef")' };
const origin = "https://${{Web.RAILWAY_PUBLIC_DOMAIN}}";
const syncUrl = `${origin}/sync`;

function database(name: string, databaseName: string, logical: boolean) {
  return service(name, {
    source: image(postgresImage),
    // Keep Postgres initialization in the image entrypoint. Create the sync
    // schema before concurrent PowerSync connections can try to create it.
    start: logical
      ? "docker-entrypoint.sh postgres -c wal_level=logical -c max_slot_wal_keep_size=2GB"
      : `sh -ec 'echo "CREATE SCHEMA IF NOT EXISTS powersync;" > /docker-entrypoint-initdb.d/powersync.sql; exec docker-entrypoint.sh postgres'`,
    env: {
      POSTGRES_DB: databaseName,
      POSTGRES_USER: "lunaris",
      POSTGRES_PASSWORD: secret,
    },
    volumeMounts: {
      "/var/lib/postgresql": volume(`${name.toLowerCase()}-data`),
    },
  });
}

function powerSyncConfig(disableMigrations = false) {
  const config = readFileSync(
    new URL("../self-host/powersync.yaml", import.meta.url),
    "utf8"
  );
  const rules = readFileSync(
    new URL("../local/config/sync_rules.yaml", import.meta.url),
    "utf8"
  ).trimEnd();
  const migrations = disableMigrations
    ? "migrations:\n  disable_auto_migration: true\n"
    : "";
  return Buffer.from(
    migrations +
      config
        .replace(
          "jwks_uri: http://api:3000/auth/jwks",
          "jwks_uri: !env PS_AUTH_JWKS"
        )
        .replace(
          "  path: sync_rules.yaml",
          "  content: |\n" +
            rules
              .split("\n")
              .map((line) => `    ${line}`)
              .join("\n")
        )
  ).toString("base64");
}

export function lunarisProject(topology: "unified" | "split") {
  const split = topology === "split";
  const postgres = database("Postgres", "lunaris", true);
  const storageDb = database("SyncStorage", "powersync_storage", false);
  const cache = redis("Redis");
  const files = service("Garage", {
    source: github("LunarisApp/lunaris", {
      branch: process.env.LUNARIS_RAILWAY_SOURCE_BRANCH ?? "main",
    }),
    build: { dockerfilePath: "infra/railway/garage/Dockerfile" },
    env: {
      GARAGE_RPC_SECRET: secret,
      GARAGE_KEY_SUFFIX: { generator: 'secret(24, "0123456789abcdef")' },
      AWS_ACCESS_KEY_ID: "GK${{GARAGE_KEY_SUFFIX}}",
      AWS_SECRET_ACCESS_KEY: secret,
    },
    volumeMounts: { "/var/lib/garage": volume("garage-data") },
  });

  const api = service("API", {
    source: image(apiImage),
    preDeploy: "bun migrate.ts",
    healthcheck: "/v1/health",
    healthcheckTimeout: 300,
    env: {
      PORT: "3000",
      API_BIND_ADDRESS: "::",
      URL: origin,
      PUBLIC_URL: origin,
      FRONTEND_URL: origin,
      POWERSYNC_URL: syncUrl,
      APP_REGION: "selfhost",
      DATABASE_HOST: postgres.env.RAILWAY_PRIVATE_DOMAIN,
      DATABASE_PORT: "5432",
      DATABASE_USER: postgres.env.POSTGRES_USER,
      DATABASE_PASSWORD: postgres.env.POSTGRES_PASSWORD,
      DATABASE_NAME: postgres.env.POSTGRES_DB,
      DATABASE_SSL: "false",
      REDIS_HOST: cache.env.RAILWAY_PRIVATE_DOMAIN,
      REDIS_PORT: "6379",
      REDIS_PASSWORD: cache.env.REDIS_PASSWORD,
      AWS_ENDPOINT_URL: "http://${{Garage.RAILWAY_PRIVATE_DOMAIN}}:3900",
      AWS_PUBLIC_ENDPOINT_URL: origin,
      AWS_DEFAULT_REGION: "garage",
      AWS_S3_BUCKET: "lunaris",
      AWS_ACCESS_KEY_ID: files.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: files.env.AWS_SECRET_ACCESS_KEY,
      BETTER_AUTH_SECRET: secret,
      LOCAL_DB_ENCRYPTION_MASTER_KEY: secret,
      AUDIT_LOG_HMAC_SECRET: secret,
      EMAIL_VERIFICATION_DISABLED: "true",
    },
  });

  const syncEnv = {
    PORT: "80",
    POWERSYNC_CONFIG_B64: powerSyncConfig(split),
    PS_POSTGRES_SOURCE_URL:
      "postgresql://${{Postgres.POSTGRES_USER}}:${{Postgres.POSTGRES_PASSWORD}}@${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/lunaris",
    PS_POSTGRES_BUCKET_URL:
      "postgresql://${{SyncStorage.POSTGRES_USER}}:${{SyncStorage.POSTGRES_PASSWORD}}@${{SyncStorage.RAILWAY_PRIVATE_DOMAIN}}:5432/powersync_storage",
    PS_AUTH_AUD: syncUrl,
    PS_AUTH_JWKS: "http://${{API.RAILWAY_PRIVATE_DOMAIN}}:3000/auth/jwks",
  };

  const sync = service("PowerSync", {
    source: image(powerSyncImage),
    start: `node service/lib/entry.js start -r ${split ? "api" : "unified"}`,
    preDeploy: split ? "node service/lib/entry.js migrate up" : undefined,
    healthcheck: "/probes/readiness",
    healthcheckTimeout: 300,
    env: syncEnv,
  });

  const web = service("Web", {
    source: github("LunarisApp/lunaris", {
      branch: process.env.LUNARIS_RAILWAY_SOURCE_BRANCH ?? "main",
    }),
    build: { dockerfilePath: "infra/railway/web/Dockerfile" },
    healthcheck: "/health",
    healthcheckTimeout: 300,
    env: {
      PORT: "80",
      PUBLIC_URL: "https://${{RAILWAY_PUBLIC_DOMAIN}}",
      TLS_MODE: "external",
      API_UPSTREAM: "${{API.RAILWAY_PRIVATE_DOMAIN}}:3000",
      SYNC_UPSTREAM: "${{PowerSync.RAILWAY_PRIVATE_DOMAIN}}:80",
      STORAGE_UPSTREAM: "${{Garage.RAILWAY_PRIVATE_DOMAIN}}:3900",
    },
  });

  const resources = [web, api, sync, postgres, storageDb, cache, files];
  if (split) {
    resources.push(
      service("PowerSyncReplication", {
        source: image(powerSyncImage),
        start: "node service/lib/entry.js start -r sync",
        // The API role initializes the storage schema before replication starts.
        preDeploy:
          "node -e 'fetch(process.env.POWERSYNC_API_HEALTH).then(r => { if (!r.ok) process.exit(1); })'",
        env: {
          ...syncEnv,
          POWERSYNC_API_HEALTH:
            "http://${{PowerSync.RAILWAY_PRIVATE_DOMAIN}}:80/probes/readiness",
        },
      })
    );
  }
  return project(split ? "Lunaris Production" : "Lunaris Unified", {
    resources,
  });
}
