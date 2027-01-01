// Reference artwork helper for Contribute objects.
// Uses the 5 bundled reference photos (Apple, Banana, Carrot, Fish, Flower).
// Custom objects added by a user render their own uploaded reference image if
// provided, or a friendly emoji fallback.

import FruitIcon, { fruitIconUrl } from "./FruitIcon";
import { useState } from "react";
import { referencePhotoFor } from "../data/referencePhotos";

export const OBJECT_EMOJI = {
  apple: "🍎",
  banana: "🍌",
  carrot: "🥕",
  vegetable: "🥕",
  fish: "🐠",
  flower: "🌸",
  "ice-cream": "🍦",
  car: "🚗",
  house: "🏠",
  tree: "🌳",
  bird: "🐦",
  cupcake: "🧁",
  cake: "🍰",
  pizza: "🍕",
  cat: "🐱",
  dog: "🐶",
  balloon: "🎈",
  star: "⭐",
  sun: "☀️",
  moon: "🌙",
  cloud: "☁️",
  heart: "❤️",
  boat: "⛵",
  rocket: "🚀",
  robot: "🤖",
  kite: "🪁",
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
  return OBJECT_EMOJI[String(slug ?? "").toLowerCase().trim()] ?? FALLBACK_EMOJI;
}

export function objectImage(slug) {
  const ref = referencePhotoFor(slug);
  if (!ref) return null;
  return { src: ref.src, alt: `${ref.name} reference photo` };
}

// Renders the best available reference for an object:
//   1. One of the 5 bundled extracted reference photos
//   2. A user-uploaded Cloudinary reference photo (reference_url)
//   3. The object emoji as a last resort
export function ObjectArt({ slug, referenceUrl = "", emoji = "" }) {
  if (fruitIconUrl(slug)) return <FruitIcon id={slug} />;
  const refPhoto = referencePhotoFor(slug);
  const [photoFailed, setPhotoFailed] = useState(false);

  if (refPhoto) {
    return (
      <img
        src={refPhoto.src}
        alt={`${refPhoto.name} reference photo`}
        loading="lazy"
        decoding="async"
        draggable="false"
      />
    );
  }

  if (referenceUrl && !photoFailed) {
    return (
      <img
        src={referenceUrl}
        alt={`${String(slug ?? "").replace(/-/g, " ")} reference`}
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={() => setPhotoFailed(true)}
      />
    );
  }

  return <span className="object-emoji">{objectEmoji(slug, emoji)}</span>;
}
