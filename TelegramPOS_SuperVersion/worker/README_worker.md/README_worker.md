# TelegramPOS SuperVersion - iPhone-friendly deploy (Cloudflare Pages + Workers + D1)

This package contains a ready-to-deploy frontend and a Cloudflare Worker backend that uses Cloudflare D1 (SQLite-like) as the database.
Everything can be deployed from an iPhone via Cloudflare dashboard and GitHub.

## What is included
- `worker/index.ts` - Cloudflare Worker that implements essential POS API endpoints.
- `worker/wrangler.toml` - example wrangler config showing D1 binding name `TELEGRAMPOS_DB`.
- `worker/migrations.sql` - SQL to create tables and seed default cashier and payment methods.
- `TelegramPOS/` - frontend + server leftover (we kept original files); frontend can be deployed to Cloudflare Pages.

## Quick deploy steps (on iPhone)
1. Upload repo to GitHub (use GitHub app or Safari -> github.com -> New repo -> Upload files).
2. In Cloudflare dashboard: Pages -> Create project -> connect GitHub repo -> framework Vite -> build `npm run build`, output `dist` -> Deploy.
3. In Cloudflare dashboard: Workers -> D1 -> Create database -> Upload `worker/migrations.sql` in the D1 SQL editor to initialize tables and seed.
4. Workers -> Create Service -> "Deploy from repo" or create a new Worker and paste `worker/index.ts` as the script. Bind the created D1 database to the Worker with the binding name `TELEGRAMPOS_DB` (match wrangler.toml).
5. Expose Worker route (e.g., `https://<your-subdomain>.workers.dev/*`) or map to your Pages domain via Functions or proxying configuration.
6. In Telegram BotFather, set domain (Pages domain) and use `web_app` URL to open the Pages frontend which will call the Worker API routes (`/api/...`).

## Notes
- This setup uses Cloudflare D1 instead of external Neon to guarantee "always-on" behavior and simpler iPhone-only deployment.
- Passwords are stored in plain text in the sample DB for speed; change to hashed passwords for production.
- If you prefer Neon Postgres instead of D1, I can adapt the worker to connect to Neon directly (requires additional configuration).

