import ART from "../components/FruitArt";

const art = (id) => () => ART[id]();

export const FRUITS = [
  { id: "apple", name: "Apple", Art: art("apple"), tone: "coral", note: "A classic with a little crunch." },
  { id: "banana", name: "Banana", Art: art("banana"), tone: "sunshine", note: "Curves make this one fun to draw." },
  { id: "blackberry", name: "Blackberry", Art: art("blackberry"), tone: "lavender", note: "Tiny circles build a big berry." },
  { id: "blueberry", name: "Blueberry", Art: art("blueberry"), tone: "sky", note: "Small, round, and full of detail." },
  { id: "grapes", name: "Grapes", Art: art("grapes"), tone: "lavender", note: "Practice repeating shapes." },
  { id: "pear", name: "Pear", Art: art("pear"), tone: "mint", note: "Try a soft, rounded outline." },
  { id: "pineapple", name: "Pineapple", Art: art("pineapple"), tone: "sunshine", note: "Add a spiky crown and texture." },
  { id: "strawberry", name: "Strawberry", Art: art("strawberry"), tone: "coral", note: "A heart-shaped fruit with seeds." },
  { id: "watermelon", name: "Watermelon", Art: art("watermelon"), tone: "mint", note: "Make a slice with stripes and seeds." },
];

export const DRAWING_MODES = [
  {
    id: "practice",
    label: "Training",
    emoji: "🖼️",
    hint: "Look at a picture and draw along.",
    detail: "Pick a fruit and keep its picture beside your canvas.",
    tone: "lavender",
  },
  {
    id: "test",
    label: "Test",
    emoji: "🧠",
    hint: "Draw a fruit from memory.",
    detail: "Choose a fruit, then draw it without a reference picture.",
    tone: "sunshine",
  },
  {
    id: "bonus",
    label: "Surprise",
    emoji: "🎁",
    hint: "Get a mystery fruit to draw.",
    detail: "We’ll pick a fruit for you. No peeking at a picture!",
    tone: "mint",
  },
];
