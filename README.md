# Uptime Dashboard — Deploy Guide (no AI billing needed)

This is a complete, working app: Postgres + API + worker + React frontend. Follow these steps to get it live on Zerops using the GUI (no Claude Code / API key required).

## 1. Push this code to GitHub
- Create a new GitHub repo (public or private).
- Push everything in this folder to it, keeping the same structure:
  ```
  api/
  worker/
  frontend/
  schema.sql
  zerops.yaml
  README.md
  ```

## 2. Add your Postgres service (if not already added)
- In your Zerops project, click **Add new service**.
- Choose **PostgreSQL**, name it `db`, pick a version like `postgresql@16`.
- Click **Create**. Wait for it to go **Active**.

## 3. Connect your API service to the repo
- Click **Add new service** → choose **Node.js** (nodejs@22) → name it `api`.
- Under its settings, connect it to your GitHub repo and branch.
- Make sure it picks up `zerops.yaml` — Zerops auto-detects the `setup: api` block and applies the right build/run commands for that service.
- Enable **Public Access / Subdomain** for this service so it gets a live URL.

## 4. Connect your worker service
- **Add new service** → Node.js → name it `worker`.
- Connect the same repo/branch. It uses the `setup: worker` block automatically.
- No public access needed — it only runs on its 5-minute crontab.

## 5. Connect your frontend service
- **Add new service** → Node.js (build only, runs as static) → name it `frontend`.
- Connect the same repo/branch. It uses the `setup: frontend` block.
- Enable **Public Access / Subdomain** — this is the URL you'll submit to judges.

## 6. First deploy
- Trigger a deploy on all three services (api, worker, frontend) — usually automatic on first connect, or click **Deploy** manually.
- Watch the build logs for each. The API auto-creates its own tables on boot (see `schema.sql` / the init logic in `api/index.js`), so you don't need to run SQL by hand — but you can also run `schema.sql` directly against the `db` service via its **Web Terminal** / `psql` if you want to be sure.

## 7. Test it
- Open the `frontend` service's public URL.
- Add a target (e.g. name "Google", url "https://google.com").
- Wait up to 5 minutes for the worker's first ping cycle, or trigger it manually the first time by opening the `worker` service and running `npm run ping-all` once from its terminal, so you have data to show immediately.
- Refresh — you should see a green/red status dot and, after a couple of cycles, a response-time chart.

## Notes
- `${db_connectionString}` and `${api_zeropsSubdomain}` in `zerops.yaml` are Zerops variables — it fills these in automatically once the referenced services exist, so create `db` and `api` before deploying `frontend`.
- If you'd rather not use GitHub, most of these services also support **manual file upload/zip** or **zcli push** from your own machine — ask if you want that route instead.
