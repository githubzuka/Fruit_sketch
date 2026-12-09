// Emoji icons for contributed objects. The database stores an emoji per
// object (auto-picked on creation); this map is the local fallback used
// when an object has none yet.

export const OBJECT_EMOJI = {
  "ice-cream": "🍦",
  vegetable: "🥕",
  flower: "🌸",
  car: "🚗",
  house: "🏠",
  tree: "🌳",
  bird: "🐦",
  cupcake: "🧁",
  cake: "🍰",
  fish: "🐠",
  pizza: "🍕",
  cat: "🐱",
  dog: "🐶",
  balloon: "🎈",
  star: "⭐",
  sun: "☀️",
  moon: "🌙",
  cloud: "☁️",
  heart: "❤️",
  apple: "🍎",
  banana: "🍌",
  boat: "⛵",
  rocket: "🚀",
  robot: "🤖",
  kite: "🪁",
  icecream: "🍦",
  fruit: "🍓",
  animal: "🐾",
  ball: "⚽",
  book: "📚",
};

export const FALLBACK_EMOJI = "🎨";

export function objectEmoji(slug, storedEmoji) {
  if (storedEmoji && typeof storedEmoji === "string" && storedEmoji.trim()) {
    return storedEmoji.trim();
  }
  return OBJECT_EMOJI[String(slug).toLowerCase().trim()] ?? FALLBACK_EMOJI;
}
