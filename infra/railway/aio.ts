// biome-ignore-all lint/suspicious/noTemplateCurlyInString: Railway resolves these references at deployment.
import { defineRailway, github, project, service, volume } from "railway/iac";

export default defineRailway(() =>
  project("Lunaris AIO", {
    resources: [
      service("Lunaris", {
        source: github("LunarisApp/lunaris", {
          branch: process.env.LUNARIS_RAILWAY_SOURCE_BRANCH ?? "main",
        }),
        build: { dockerfilePath: "infra/railway/aio/Dockerfile" },
        env: {
          PORT: "8080",
          PUBLIC_URL: "https://${{RAILWAY_PUBLIC_DOMAIN}}",
        },
        healthcheck: "/v1/health",
        healthcheckTimeout: 300,
        volumeMounts: { "/data": volume("lunaris-data") },
      }),
    ],
  })
);
