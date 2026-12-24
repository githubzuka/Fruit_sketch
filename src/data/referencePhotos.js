// Five extracted real reference photos used in the Contribute sketch studio.
// Bundled as small WebP files so they load instantly and never break offline.
import apple from "../assets/references/apple.webp";
import banana from "../assets/references/banana.webp";
import carrot from "../assets/references/carrot.webp";
import fish from "../assets/references/fish.webp";
import flower from "../assets/references/flower.webp";

export const REFERENCE_PHOTOS = [
  { slug: "apple", name: "Apple", label: "Apple", emoji: "🍎", src: apple },
  { slug: "banana", name: "Banana", label: "Banana", emoji: "🍌", src: banana },
  { slug: "carrot", name: "Carrot", label: "Carrot", emoji: "🥕", src: carrot },
  { slug: "fish", name: "Fish", label: "Fish", emoji: "🐠", src: fish },
  { slug: "flower", name: "Flower", label: "Flower", emoji: "🌸", src: flower },
];

export const REFERENCE_SLUGS = new Set(REFERENCE_PHOTOS.map((item) => item.slug));

export function referencePhotoFor(slug) {
  const key = String(slug ?? "").toLowerCase().trim();
  return REFERENCE_PHOTOS.find((item) => item.slug === key) ?? null;
}
