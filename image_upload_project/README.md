# FruitSketch Backend (Flask)

The API stores accounts, contributed sketches and objects in **MongoDB**, and
uploaded images in **Cloudinary**. The React frontend talks to it at
`http://localhost:5000` (override with `VITE_API_URL` in the frontend).

## Why it may not start

The most common causes are:

1. **Dependencies not installed** — run `pip install -r requirements.txt`.
2. **Broken virtualenv** — the `venv` folder is machine-specific (it stores an
   absolute path to the Python interpreter). If the project was copied from
   another PC, delete `venv` and recreate it:

   ```powershell
   Remove-Item venv -Recurse -Force
   python -m venv venv
   .\venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

3. **Missing credentials** — copy `.env.example` to `.env` and fill in the
   Cloudinary keys and the MongoDB URI. The app now exits immediately with a
   clear message if any of these are missing.

## Run

```powershell
cd image_upload_project
.\venv\Scripts\python.exe app.py
```

The API listens on `http://127.0.0.1:5000`. Options via environment variables:

| variable | default | purpose |
|---|---|---|
| `FLASK_HOST` | `127.0.0.1` | bind address |
| `FLASK_PORT` | `5000` | port |
| `FLASK_DEBUG` | `0` | `1` enables the debug auto-reloader |

## Endpoints

| method | path | purpose |
|---|---|---|
| GET | `/objects` | list contribute objects with sketch counts |
| POST | `/objects` | add an object (optional reference image) |
| POST | `/drawings` | upload a contributed sketch |
| GET | `/contributors` | top contributors leaderboard |
| POST | `/auth/signup`, `/auth/login`, `/auth/logout` | account auth |
| GET | `/auth/me` | current session user |
| GET | `/admin/overview` | admin stats |
| POST | `/admin/feature-contributor`, `/admin/feature-image` | admin toggles |

Admin accounts are not hardcoded or auto-seeded. To grant admin access, sign up normally and update that user document in MongoDB (`image_database.users`) to set `role: "admin"`.

## Maintenance scripts (repo root `scripts/`)

- `repair_database.py` — re-tag objects that fell back to the generic emoji and
  remove leftover test users.
- `fetch_reference_images.py` (repo root) — fill `reference_url` for objects
  from the Openverse API. Run it once; it skips objects that already have one.
