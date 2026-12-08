# Lunaris on Railway

| Layout | PowerSync | Railway services |
| --- | --- | --- |
| [AIO](aio.ts) | Unified, inside Lunaris | One service with a persistent `/data` volume |
| [Unified](unified.ts) | One service for API and replication | Web, Lunaris API, PowerSync, Postgres, sync storage Postgres, Redis, Garage |
| [Production](production.ts) | Separate API and replication services | Unified layout plus a private replication service |

AIO stores PostgreSQL, Redis, Garage files, and its generated secrets on the
same volume. Back up the entire volume together. The other layouts give both
databases, Redis, and Garage separate volumes.
The production layout separates the PowerSync roles, as in Lunaris production.
The API role migrates PowerSync storage before the single replication worker
starts. Scale the API role independently after the initial deployment.

## Create an unpublished Railway template

1. Make the Dockerfiles available on the GitHub branch configured in the
   blueprints. Install their Railway IaC dependency with
   `npm install --prefix infra/railway`.
2. Create a fresh seed project in Railway and link it with
   `railway link --project <project-id>`. Use one seed project per layout.
   Run `railway config plan --file infra/railway/<layout>.ts` and
   `railway config apply --file infra/railway/<layout>.ts`.
3. Generate a Railway domain for the single public service. Run
   `railway domain --service Lunaris --port 8080` for AIO or
   `railway domain --service Web --port 80` otherwise. Redeploy the affected
   services if the initial deployment started before the domain existed.
4. Verify `/v1/health` and `/sync/probes/readiness` at the public origin.
   Check that sign-in, sync, and attachment uploads work before sharing.
5. Run `railway templates create --project <project-id> --environment production`.
   In the template editor, verify the public port, volumes, and reference
   variables. Replace any copied seed credentials with template generators
   or service references. In particular, use 64 hex characters for
   `LOCAL_DB_ENCRYPTION_MASTER_KEY`.

API and Web images are pinned to the same Lunaris release. Update both image
digests and the PowerSync rules together when updating a release.
