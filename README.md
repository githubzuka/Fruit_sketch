# FruitSketch

FruitSketch is a kid-friendly fruit drawing app with training, test, and surprise modes.

## Run locally

The app needs **both** servers running: the Flask backend on `:5000` and the Vite frontend on `:5173`.

The easiest way on Windows is to **double-click `start-dev.bat`** in the project root — it starts the backend, waits until it answers, then starts the frontend.

Or from a terminal in the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-dev.ps1
```

Or start them manually in two terminals:

```powershell
# terminal 1 — backend (or double-click start-backend.bat)
cd image_upload_project
.\venv\Scripts\python.exe app.py

# terminal 2 — frontend
npm install
npm run dev
```

### `running scripts is disabled on this system`

PowerShell blocks the `npm.ps1` shim when its execution policy is `Restricted`. Fix it once (no admin needed):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Then `npm install` / `npm run dev` work directly in PowerShell. As a quick alternative without changing the policy, use `npm.cmd` instead of `npm`, or run commands from `cmd.exe`.

Open the local URL printed by Vite (usually `http://localhost:5173`). If the backend is not running, the Contribute page shows a "Backend not connected" notice with the steps above. To create and preview a production build:

```bash
npm run build
npm run preview
```

## Features

- Choose a mode, then select a fruit image for Training or Test; Surprise picks a fruit at random.
- Training keeps the selected dataset image beside the canvas. Test and Surprise show only the fruit name.
- Draw with a mouse, touch screen, or stylus; use the pencil, eraser, brush, colors, and brush-size controls.
- Submit a drawing when ready. Submission is only a UI confirmation; it does not train a model or send data anywhere.
- Browse the fruit library, start designs, and visit the parent dashboard.
- Use the responsive sign-in and sign-up demo screens.

Sign-in, sign-up, contributions and the leaderboard are powered by the Flask + MongoDB backend in `image_upload_project/` — see that folder's README to start it.

## Artwork

All illustrations are **extracted from QuickDraw bitmaps** (hand-drawn
sketches), not drawn inline:

- `scripts/extract_fruit_assets.py` picks one representative sketch per fruit
  from `FruitSketch_Dataset/` and writes 256×256 PNG + WebP into
  `src/assets/fruits/`. The drawing screens render them via
  `src/components/FruitArt.jsx`.
- `scripts/extract_object_assets.py` does the same for **every Contribute
  object** (fruits, ice cream, carrot, flower, car, house, tree, bird, cake,
  fish, pizza, hamburger, bus, ...), writing into `src/assets/objects/`. It
  uses the fruit picks plus hand-verified sketches from QuickDraw categories
  downloaded on demand into `FruitSketch_Dataset/_extra/`. The Contribute
  cards render them via `src/components/ObjectArt.jsx`.
- The header/footer/auth logo and the favicons are generated from the extracted
  apple sketch (`Logo.jsx`, `scripts/make_favicons.py`,
  `scripts/make_og_image.py`) — there are no hand-drawn SVG logos.

Both extractors render through `<picture>` (WebP first, PNG fallback) on a
transparent background in the site's indigo palette. Re-run them if the
dataset changes.

## Project layout

```text
src/
  assets/fruits/  Extracted fruit sketch images (PNG + WebP)
  assets/objects/ Extracted sketches for every Contribute object (PNG + WebP)
  components/     Header, logo, fruit art, object art, pickers, drawing canvas
  data/           Fruit metadata and API client
  pages/          Drawing, fruit library, templates, dashboard, auth screens
  seo/meta.js     Per-route title, description, canonical and JSON-LD
  App.jsx         Routes and shared app state
  main.jsx        React entry point
  index.css       Global styles and responsive layouts
scripts/          Asset extraction, favicon/OG generation, DB repair
image_upload_project/  Flask API (MongoDB + Cloudinary)
start-dev.bat / start-dev.ps1   Launch backend + frontend together
start-backend.bat               Launch just the Flask backend
```

## Backend

```powershell
cd image_upload_project
.\venv\Scripts\python.exe app.py
```

See `image_upload_project/README.md` for setup and troubleshooting.
