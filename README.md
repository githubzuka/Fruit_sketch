# FruitSketch

FruitSketch is a kid-friendly fruit drawing app with training, test, and surprise modes.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). To create and preview a production build:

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

Sign-in and sign-up are front-end demo flows; real accounts require an authentication service.

## Project layout

```text
src/
  components/   Header, mode and fruit pickers, and drawing canvas
  data/         Fruit metadata and representative images from the local dataset
  pages/        Drawing, fruit library, templates, dashboard, and auth screens
  App.jsx       Routes and shared app state
  main.jsx      React entry point
  index.css     Global styles and responsive layouts
```
