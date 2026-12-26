// Fruit reference art.
//
//  * `FruitPhoto` renders the extracted REAL colour fruit photo
//    (src/assets/fruits_photo/<id>.webp, built by scripts/build_real_fruit_photos.py)
//    and falls back to the extracted sketch PNG if the photo is missing.
//  * The default export (`ART[id]`) renders the extracted QuickDraw sketch
//    (PNG + WebP) pulled from FruitSketch_Dataset by scripts/extract_fruit_assets.py.

import { useState } from "react";

import appleWebp from "../assets/fruits/apple.webp";
import applePng from "../assets/fruits/apple.png";
import bananaWebp from "../assets/fruits/banana.webp";
import bananaPng from "../assets/fruits/banana.png";
import blackberryWebp from "../assets/fruits/blackberry.webp";
import blackberryPng from "../assets/fruits/blackberry.png";
import blueberryWebp from "../assets/fruits/blueberry.webp";
import blueberryPng from "../assets/fruits/blueberry.png";
import grapesWebp from "../assets/fruits/grapes.webp";
import grapesPng from "../assets/fruits/grapes.png";
import pearWebp from "../assets/fruits/pear.webp";
import pearPng from "../assets/fruits/pear.png";
import pineappleWebp from "../assets/fruits/pineapple.webp";
import pineapplePng from "../assets/fruits/pineapple.png";
import strawberryWebp from "../assets/fruits/strawberry.webp";
import strawberryPng from "../assets/fruits/strawberry.png";
import watermelonWebp from "../assets/fruits/watermelon.webp";
import watermelonPng from "../assets/fruits/watermelon.png";

// Real colour photos (Vite returns undefined for a missing optional asset in a
// try/catch-less import chain, so we resolve them through a manifest map).
const PHOTO_URLS = import.meta.glob("../assets/fruits_photo/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

const photoFor = (id) => {
  const hit = Object.entries(PHOTO_URLS).find(([path]) => path.endsWith(`/fruits_photo/${id}.webp`));
  return hit ? hit[1] : null;
};

const SOURCES = {
  apple: { webp: appleWebp, png: applePng, alt: "Apple sketch" },
  banana: { webp: bananaWebp, png: bananaPng, alt: "Banana sketch" },
  blackberry: { webp: blackberryWebp, png: blackberryPng, alt: "Blackberry sketch" },
  blueberry: { webp: blueberryWebp, png: blueberryPng, alt: "Blueberry sketch" },
  grapes: { webp: grapesWebp, png: grapesPng, alt: "Grapes sketch" },
  pear: { webp: pearWebp, png: pearPng, alt: "Pear sketch" },
  pineapple: { webp: pineappleWebp, png: pineapplePng, alt: "Pineapple sketch" },
  strawberry: { webp: strawberryWebp, png: strawberryPng, alt: "Strawberry sketch" },
  watermelon: { webp: watermelonWebp, png: watermelonPng, alt: "Watermelon sketch" },
};

function makeArt(id) {
  const { webp, png, alt } = SOURCES[id];
  return function Art() {
    return (
      <picture>
        <source type="image/webp" srcSet={webp} />
        <img src={png} alt={alt} loading="lazy" decoding="async" draggable="false" />
      </picture>
    );
  };
}

const ART = Object.fromEntries(Object.keys(SOURCES).map((id) => [id, makeArt(id)]));

export function FruitArt({ id }) {
  const Art = ART[id];
  return Art ? <Art /> : null;
}

/** Real colour fruit photo with graceful fallback to the extracted sketch. */
export function FruitPhoto({ id, alt = "" }) {
  const photo = photoFor(id);
  const [photoFailed, setPhotoFailed] = useState(false);
  const src = SOURCES[id];

  if (photo && !photoFailed) {
    return (
      <img
        src={photo}
        alt={alt || `${id} photo`}
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={() => setPhotoFailed(true)}
      />
    );
  }
  if (!src) return null;
  return (
    <picture>
      <source type="image/webp" srcSet={src.webp} />
      <img src={src.png} alt={alt || src.alt} loading="lazy" decoding="async" draggable="false" />
    </picture>
  );
}

export function fruitPhotoUrl(id) {
  return photoFor(id) ?? SOURCES[id]?.webp ?? null;
}

export default ART;
