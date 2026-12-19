# Deploying FruitSketch

The app has two pieces that deploy separately:

| Piece | Folder | Needs |
|---|---|---|
| **Frontend** (React + Vite) | repo root | Node — builds to `dist/`, served by `node server.js` |
| **Backend** (Flask + MongoDB + Cloudinary) | `image_upload_project/` | Python — run with gunicorn |

## Frontend on Vercel (`drawwithuss.vercel.app`)

The frontend is deployed on Vercel; the Flask API is deployed separately on
Render (`https://fruitsketch-api.onrender.com`).

**How they connect:** the production build calls the same-origin path `/api`
(`src/data/api.js`), and `vercel.json` rewrites `/api/*` to
`https://fruitsketch-api.onrender.com/*`. The browser therefore only talks to
`drawwithuss.vercel.app` — no CORS preflight and no cross-site cookies, so
login sessions keep working. No Vercel environment variable is required.

If the Render API URL ever changes, update it in **two** places:
`vercel.json` (`rewrites[0].destination`) and, if you want direct calls from
another host, set `VITE_API_URL` there.

The Flask side still accepts the Vercel origin
(`https://drawwithuss.vercel.app` is in `ALLOWED_ORIGINS` in
`image_upload_project/app.py`) in case you ever call the API directly.

> Remember: a free Render service sleeps after inactivity — the first request
> can take ~30s to wake it. Vercel's rewrite has a timeout; a cold backend may
> make the first load slow, so reload once it is awake.

> Render frontend (`node server.js`) does not have the Vercel rewrite — set
> `VITE_API_URL=https://fruitsketch-api.onrender.com` in its environment.

## Why the first Render deploy failed

Render ran `npm run dev` (Vite dev server), which was bound to `127.0.0.1:5173`
— Render only detects a service when it listens on **`0.0.0.0`** on **`$PORT`**.
It also never saw the port open, so the deploy timed out.

**Fixed:**
- `server.js` — a tiny static server that serves `dist/` on `0.0.0.0:$PORT`
  (with SPA fallback for client-side routes).
- `package.json` → `"start": "node server.js"`.
- `vite.config.js` — binds `0.0.0.0:$PORT` automatically when `PORT` is set
  (so even `npm run dev` works on a host).

## Frontend on Render

**Option A — Blueprint (recommended):** the repo has a `render.yaml`:

```yaml
buildCommand: npm install && npm run build
startCommand: npm run start
```

**Option B — manual Web Service settings:**

| Setting | Value |
|---|---|
| Runtime | Node |
| Build Command | `npm install && npm run build` |
| Start Command | `npm run start` |
| Health Check Path | `/` |
| Env var | `VITE_API_URL` = the URL of your deployed Flask API (set in Render → Environment) |

> `VITE_API_URL` must use the **`VITE_`** prefix — Vite ignores
> `REACT_APP_*`. (The API client also reads `REACT_APP_API_URL` as a fallback.)

## Backend (Flask) on Render

Create a second **Web Service** with root directory `image_upload_project`.

| Setting | Value |
|---|---|
| Runtime | Python |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `gunicorn -w 2 -b 0.0.0.0:$PORT app:app` |
| Health Check Path | `/objects` |

Environment variables (Render dashboard → Environment):

```
MONGO_URI=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
FLASK_SECRET_KEY=<long random string>
CORS_ORIGINS=https://<your-frontend>.onrender.com
```

`CORS_ORIGINS` (comma-separated) allows the deployed frontend origin. When any
`https://` origin is set, the session cookie automatically switches to
`SameSite=None; Secure` so login works across the two domains.

A `Procfile` (`web: gunicorn -w 2 -b 0.0.0.0:$PORT app:app`) is included, so
Render picks the start command up automatically.

## Local development

```powershell
powershell -ExecutionPolicy Bypass -File .\start-dev.ps1
```

Backend on `:5000`, frontend on `:5173`.
