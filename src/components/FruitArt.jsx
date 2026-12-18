// Fruit reference art — extracted sketch images (PNG + WebP) pulled from the
// FruitSketch_Dataset by scripts/extract_fruit_assets.py.
// Each component renders the extracted art as an <img> inside a <picture>
// so modern browsers get the smaller WebP while others fall back to PNG.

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

export default ART;
