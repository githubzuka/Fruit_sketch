import { createElement } from "react";

import FruitIcon from "../components/FruitIcon";

const art = (id) => () => ART[id]();
// Real colour photo (extracted WebP) — used everywhere a fruit picture is shown.

const icon = (id) => () => createElement(FruitIcon, { id });

export const FRUITS = [
  {
    id: "apple",
    name: "Apple",
    Art: icon("apple"),
    tone: "coral",
    note: "A classic round fruit with a crisp crunch.",
    steps: [
      "Draw a soft round shape with a tiny dip on top.",
      "Add a short brown stem pointing slightly up.",
      "Sketch one cheerful green leaf beside the stem!",
    ],
  },
  {
    id: "banana",
    name: "Banana",
    Art: icon("banana"),
    tone: "sunshine",
    note: "Big smiling curves make this super fun to draw.",
    steps: [
      "Draw a long smiling curve like a crescent moon.",
      "Connect the ends with a softer curve on top.",
      "Color it bright yellow and add brown tips!",
    ],
  },
  {
    id: "blackberry",
    name: "Blackberry",
    Art: icon("blackberry"),
    tone: "lavender",
    note: "Tiny bumpy circles build a yummy berry.",
    steps: [
      "Lightly draw an oval berry outline.",
      "Fill it with lots of little round bumps.",
      "Add a tiny green leaf crown at the top!",
    ],
  },
  {
    id: "blueberry",
    name: "Blueberry",
    Art: icon("blueberry"),
    tone: "sky",
    note: "Small, plump, and cute with a star crown.",
    steps: [
      "Draw one or two plump blue circles.",
      "Add a tiny zig-zag star crown on top.",
      "Drop a light dot for a shiny glow!",
    ],
  },
  {
    id: "grapes",
    name: "Grapes",
    Art: icon("grapes"),
    tone: "lavender",
    note: "Practice repeating circle shapes in a bunch.",
    steps: [
      "Draw a row of 3–4 circles on top.",
      "Add smaller rows underneath like a triangle.",
      "Finish with a curly vine and small stem!",
    ],
  },
  {
    id: "pear",
    name: "Pear",
    Art: icon("pear"),
    tone: "mint",
    note: "Try a soft curvy outline — narrow top, round bottom.",
    steps: [
      "Draw a small circle on top of a bigger circle.",
      "Smooth the sides into a cozy bell shape.",
      "Add a tiny stem and bright green leaf!",
    ],
  },
  {
    id: "pineapple",
    name: "Pineapple",
    Art: icon("pineapple"),
    tone: "sunshine",
    note: "Add a spiky green crown and criss-cross pattern.",
    steps: [
      "Draw a big golden oval for the body.",
      "Add spiky leaves sticking up like a crown.",
      "Draw criss-cross lines for the fun texture!",
    ],
  },
  {
    id: "strawberry",
    name: "Strawberry",
    Art: icon("strawberry"),
    tone: "coral",
    note: "A sweet heart-shaped berry with tiny seeds.",
    steps: [
      "Draw a soft rounded heart or triangle shape.",
      "Add spiky green leaves across the top.",
      "Dot little yellow seeds all around!",
    ],
  },
  {
    id: "watermelon",
    name: "Watermelon",
    Art: icon("watermelon"),
    tone: "mint",
    note: "Make a juicy slice with green rind and seeds.",
    steps: [
      "Draw a big friendly triangle or half-circle.",
      "Add a curved green stripe along the bottom rind.",
      "Color the middle bright red and dot dark seeds!",
    ],
  },
];

export const DRAWING_MODES = [
  {
    id: "practice",
    label: "Training",
    emoji: "🖼️",
    hint: "Follow the fruit drawing & step-by-step tip.",
    detail: "Pick a colorful fruit and keep its drawing and tips beside your canvas.",
    tone: "lavender",
  },
  {
    id: "test",
    label: "Test",
    emoji: "🧠",
    hint: "Draw a fruit from memory — then see your level!",
    detail: "Choose a fruit, draw it without peeking, and submit to get your score.",
    tone: "sunshine",
  },
  {
    id: "bonus",
    label: "Surprise",
    emoji: "🎁",
    hint: "Get a mystery fruit challenge!",
    detail: "We’ll pick a surprise fruit for you. Draw it and unlock your report!",
    tone: "mint",
  },
];
