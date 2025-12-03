# Deploying TelegramPOS from iPhone (step-by-step)

This README explains how to deploy the provided TelegramPOS project entirely from an iPhone:
- Frontend → Cloudflare Pages (free, always-on)
- Backend → Cloudflare Workers (serverless, free tier always-on)
- Database → Neon (free Postgres)

Prerequisites on iPhone:
- GitHub account (use Safari or GitHub app)
- Cloudflare account (Safari)
- Neon (or Supabase) account (Safari)
- Telegram (for BotFather) app

## 1) Push code to GitHub
1. Open github.com in Safari or GitHub iOS app.
2. Create a new repository (e.g. `telegram-pos`) and upload repository files (use "Add file" → "Upload files").
3. Commit.

## 2) Create Neon (Postgres) database
1. Open https://neon.tech and create a free project.
2. Create a branch and get the `connection string` (DATABASE_URL).
3. Save the `DATABASE_URL` for later.

## 3) Cloudflare Pages (frontend)
1. Open https://dash.cloudflare.com → Pages → Create project.
2. Connect GitHub repository `telegram-pos`.
3. Framework preset: `Vite` (or set build command `npm run build`, output `dist`).
4. Deploy. Note domain e.g. `https://telegrampos.pages.dev`.

## 4) Cloudflare Workers (backend)
We provide a worker-compatible API bundle in this repo (you can use the `server` code with minor adjustments).
Two approaches:
- Quick: Deploy existing Express server to Render (via web UI) — simpler but may sleep on free tier.
- Preferred free always-on: Port endpoints to Cloudflare Workers (we provide guidance / boilerplate).

### Minimal Worker steps (high level):
1. In Cloudflare dashboard → Workers → Create Service.
2. Choose GitHub import pointing to this repo and a worker entrypoint (we will provide worker-ready handlers).
3. Set environment variables in Cloudflare dashboard:
   - `DATABASE_URL` (Neon)
   - `JWT_SECRET` (random string)
4. Deploy.

## 5) Migrate DB and seed
1. Use Drizzle or psql console (Neon provides a SQL editor in dashboard).
2. Run migrations (drizzle-kit) or create tables via SQL.
3. Run the seed script to create default payment methods and user `MARETTI` (password `1312`).
   - If you don't have a terminal on iPhone, you can run SQL seed steps manually in Neon SQL editor (we provide SQL snippets).

## 6) Telegram bot setup
1. In Telegram app, chat with @BotFather.
2. Create a bot `/newbot`, copy token.
3. Use `/setdomain` to add your Pages domain (e.g. `https://telegrampos.pages.dev`).
4. In your bot messages, provide an inline keyboard with `web_app` URL pointing to your Pages URL.

## Notes & tips
- Cloudflare Pages is ideal for the frontend (always-on, free).  
- Cloudflare Workers + Neon is the best free combo for always-on backend + DB.  
- If anything is unclear, open an issue in the repo and we will provide step-by-step SQL or a worker-ready zip.

