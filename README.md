# CHESS project management dashboard

On GitHub Pages, the dashboard saves in the current browser profile and loads existing Pages records on first use. Each push to master or main publishes the static build (`npm run build:pages`).

For localhost and private deployments, the React dashboard reads and writes through the same-origin `/chess-project-management/api/workspace` endpoint. The Node server connects to MongoDB. Projects, cycles (including schedules and bookings), support staff, and detectors live in four collections. A transaction saves linked edits together and checks the workspace revision. Other open sessions refresh on focus and every 15 seconds. Appearance is a per-device preference.

## Run locally

Use Node 24, Docker Engine, and Docker Compose v2. From the repository root, run:

```sh
npm ci
npm run db:up
npm run dev
```

Open [the local dashboard](http://localhost:5173/chess-project-management/). Use the same hostname and port you used previously to see that browser’s saved work.

`db:up` creates a private `.env.development.local` on first use and starts an authenticated, single-member MongoDB replica set. The portal connects with a database-scoped application user. MongoDB listens on host loopback port 27028. Docker volumes `chess-portal-local_mongo-data` and `chess-portal-local_mongo-config` survive container replacement and host restarts. Keep the generated credential file with the local installation. Vite loads its database URI from that file for both development and local build previews.

To stop the database while retaining its data, run `docker compose --env-file .env.development.local -f compose.local.yaml stop`. Run `npm run db:up` to resume. A new local database starts with the example projects and cycles. A new deployed database starts empty.

## Bring over browser data

On the first visit from a browser with saved dashboard records, choose **Import browser data** to review and use those records, or **Use database** to keep the shared workspace. The import preserves the browser copy. In an existing workspace it adds missing records. Replacing overlapping records requires selecting the replacement option. Projects match by project number, cycles by name, and laboratory resources by ID.

Browser storage belongs to its original origin and browser profile. For a move from GitHub Pages or another hostname, open the old dashboard in that profile and run this in its browser console to download its dashboard records:

```js
const keys = ["cornell-chess-pages-workspace-v1", "cornell-chess-projects-v2", "cornell-chess-projects-v1", "cornell-chess-cycle-planner-v1", "cornell-chess-support-roster-v1", "cornell-chess-detectors-v1"];
const records = Object.fromEntries(keys.filter(k => localStorage.getItem(k) !== null).map(k => [k, localStorage.getItem(k)]));
const link = document.createElement("a");
link.href = URL.createObjectURL(new Blob([JSON.stringify(records)], {type: "application/json"}));
link.download = "chess-browser-export.json";
link.click();
```

On the new dashboard, open **Laboratory settings → Import a previous browser’s data** and select the file. Treat it as a copy of the project data. The same importer accepts the **Download edits** file from a revision conflict. Review overlaps before applying a recovery file.

## Private deployment

| Environment | Trigger | Server-side database configuration |
| --- | --- | --- |
| Local | `npm run dev` or `npm run preview` | Generated `.env.development.local` |
| Staging | Push to `staging` | GitHub environment `staging`, secret `MONGODB_URI` |
| Production | Push to `master` or `main` | GitHub environment `production`, secret `MONGODB_URI` |

The workflow tests and builds the app on GitHub-hosted runners. Once private deployments are enabled, a dedicated self-hosted runner on the target application host builds and starts the web and API container via `compose.deploy.yaml`. The same frontend build uses a relative API URL in every environment. The environment secret is supplied only to the running server. The private deployment and static Pages workflows run independently.

1. Provision a MongoDB replica set or sharded cluster reachable from the application host. Grant the application user `readWrite` on its own database. Use separate databases and credentials for staging and production. Configure backups and test restoring them. For a consistent backup across collections, use a replica-set snapshot or pause portal writes while making the backup.
2. Create the two GitHub environments with deployment branch restrictions. Set each environment’s `MONGODB_URI` to a URI with an explicit database name, such as `mongodb+srv://USER:PASSWORD@CLUSTER/chess_portal?authSource=admin`. Percent-encode credentials. The deployed driver requires TLS. For an internal CA, mount the CA certificate into the app container and set `tlsCAFile` in the URI.
3. Register a dedicated Linux runner with Docker Compose on each application host. Use the labels `portal-staging` and `portal-production` respectively. Restrict runners and deploy branches to trusted code and configure environment approvals as appropriate.
4. Put an authenticated HTTPS reverse proxy in front of the application. Forward the full base path, preserve the Host header, strip client-supplied `X-Forwarded-User`, and set that header from the authenticated session. Restrict access to authorized portal editors. Set the GitHub environment variable `KELLY_PROXY_USER` to Kelly Nygren’s exact authenticated proxy login to grant her support roster editing rights. With that variable unset, deployed support rosters are read-only. The loopback development server uses Kelly’s profile. Keep the application port private to the trusted proxy. Compose publishes it on loopback port 3100 by default. Set the environment variable `PORTAL_PORT` in GitHub if the host needs another port.
5. Set the **repository variable** `PRIVATE_DEPLOY_ENABLED=true` when the hosts, secrets, and proxy are ready. A push to a mapped branch or a manual workflow run on that branch deploys the corresponding environment. Compose waits for the application’s `/healthz` database check.

## Verification

`npm test` checks the project workflow. With the local MongoDB service running, `npm run test:db` exercises transactional updates, concurrent writers, stale revisions, retries and rollback in a disposable database. `npm run build` creates the production frontend.
