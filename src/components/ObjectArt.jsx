// Extracted reference sketches for Contribute objects.
//
// Every object slug maps to a 256x256 PNG + WebP line-art file in
// src/assets/objects/, produced by scripts/extract_object_assets.py from
// QuickDraw bitmaps (FruitSketch_Dataset + on-demand QuickDraw categories).
// The UI renders them through <picture> (WebP first, PNG fallback).
//
// Emoji are only the last-resort fallback for objects that have neither a
// stored reference photo nor a pre-extracted sketch (brand-new objects a user
// just created before an admin adds a reference).

import appleWebp from "../assets/objects/apple.webp";
import applePng from "../assets/objects/apple.png";
import bananaWebp from "../assets/objects/banana.webp";
import bananaPng from "../assets/objects/banana.png";
import blackberryWebp from "../assets/objects/blackberry.webp";
import blackberryPng from "../assets/objects/blackberry.png";
import blueberryWebp from "../assets/objects/blueberry.webp";
import blueberryPng from "../assets/objects/blueberry.png";
import grapesWebp from "../assets/objects/grapes.webp";
import grapesPng from "../assets/objects/grapes.png";
import pearWebp from "../assets/objects/pear.webp";
import pearPng from "../assets/objects/pear.png";
import pineappleWebp from "../assets/objects/pineapple.webp";
import pineapplePng from "../assets/objects/pineapple.png";
import strawberryWebp from "../assets/objects/strawberry.webp";
import strawberryPng from "../assets/objects/strawberry.png";
import watermelonWebp from "../assets/objects/watermelon.webp";
import watermelonPng from "../assets/objects/watermelon.png";
import flowerWebp from "../assets/objects/flower.webp";
import flowerPng from "../assets/objects/flower.png";
import iceCreamWebp from "../assets/objects/ice-cream.webp";
import iceCreamPng from "../assets/objects/ice-cream.png";
import vegetableWebp from "../assets/objects/vegetable.webp";
import vegetablePng from "../assets/objects/vegetable.png";
import carWebp from "../assets/objects/car.webp";
import carPng from "../assets/objects/car.png";
import houseWebp from "../assets/objects/house.webp";
import housePng from "../assets/objects/house.png";
import treeWebp from "../assets/objects/tree.webp";
import treePng from "../assets/objects/tree.png";
import birdWebp from "../assets/objects/bird.webp";
import birdPng from "../assets/objects/bird.png";
import cupcakeWebp from "../assets/objects/cupcake.webp";
import cupcakePng from "../assets/objects/cupcake.png";
import fishWebp from "../assets/objects/fish.webp";
import fishPng from "../assets/objects/fish.png";
import pizzaWebp from "../assets/objects/pizza.webp";
import pizzaPng from "../assets/objects/pizza.png";
import robotWebp from "../assets/objects/robot.webp";
import robotPng from "../assets/objects/robot.png";
import cakeWebp from "../assets/objects/cake.webp";
import cakePng from "../assets/objects/cake.png";
import kiteWebp from "../assets/objects/kite.webp";
import kitePng from "../assets/objects/kite.png";
import sparrowWebp from "../assets/objects/sparrow.webp";
import sparrowPng from "../assets/objects/sparrow.png";
import burgerWebp from "../assets/objects/burger.webp";
import burgerPng from "../assets/objects/burger.png";
import speakerWebp from "../assets/objects/speaker.webp";
import speakerPng from "../assets/objects/speaker.png";
import busWebp from "../assets/objects/bus.webp";
import busPng from "../assets/objects/bus.png";

const OBJECT_IMAGES = {
  apple: { webp: appleWebp, png: applePng, alt: "Apple sketch" },
  banana: { webp: bananaWebp, png: bananaPng, alt: "Banana sketch" },
  blackberry: { webp: blackberryWebp, png: blackberryPng, alt: "Blackberry sketch" },
  blueberry: { webp: blueberryWebp, png: blueberryPng, alt: "Blueberry sketch" },
  grapes: { webp: grapesWebp, png: grapesPng, alt: "Grapes sketch" },
  pear: { webp: pearWebp, png: pearPng, alt: "Pear sketch" },
  pineapple: { webp: pineappleWebp, png: pineapplePng, alt: "Pineapple sketch" },
  strawberry: { webp: strawberryWebp, png: strawberryPng, alt: "Strawberry sketch" },
  watermelon: { webp: watermelonWebp, png: watermelonPng, alt: "Watermelon sketch" },
  flower: { webp: flowerWebp, png: flowerPng, alt: "Flower sketch" },
  "ice-cream": { webp: iceCreamWebp, png: iceCreamPng, alt: "Ice cream sketch" },
  vegetable: { webp: vegetableWebp, png: vegetablePng, alt: "Vegetable sketch" },
  car: { webp: carWebp, png: carPng, alt: "Car sketch" },
  house: { webp: houseWebp, png: housePng, alt: "House sketch" },
  tree: { webp: treeWebp, png: treePng, alt: "Tree sketch" },
  bird: { webp: birdWebp, png: birdPng, alt: "Bird sketch" },
  cupcake: { webp: cupcakeWebp, png: cupcakePng, alt: "Cupcake sketch" },
  fish: { webp: fishWebp, png: fishPng, alt: "Fish sketch" },
  pizza: { webp: pizzaWebp, png: pizzaPng, alt: "Pizza sketch" },
  robot: { webp: robotWebp, png: robotPng, alt: "Robot sketch" },
  cake: { webp: cakeWebp, png: cakePng, alt: "Cake sketch" },
  kite: { webp: kiteWebp, png: kitePng, alt: "Kite sketch" },
  sparrow: { webp: sparrowWebp, png: sparrowPng, alt: "Sparrow sketch" },
  burger: { webp: burgerWebp, png: burgerPng, alt: "Burger sketch" },
  speaker: { webp: speakerWebp, png: speakerPng, alt: "Speaker sketch" },
  bus: { webp: busWebp, png: busPng, alt: "Bus sketch" },
};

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

export function objectImage(slug) {
  return OBJECT_IMAGES[String(slug).toLowerCase().trim()] ?? null;
}

// Renders the best available reference for an object:
//   1. the extracted sketch asset (bundled, always loads)
//   2. an admin/user-uploaded reference photo (reference_url), if the object
//      has no bundled sketch
//   3. the object emoji as a last resort
export function ObjectArt({ slug, referenceUrl = "", emoji = "" }) {
  const image = objectImage(slug);

  if (image) {
    return (
      <picture>
        <source type="image/webp" srcSet={image.webp} />
        <img src={image.png} alt={image.alt} loading="lazy" decoding="async" draggable="false" />
      </picture>
    );
  }

  if (referenceUrl) {
    return <img src={referenceUrl} alt="" loading="lazy" draggable="false" />;
  }

  return <span className="object-emoji">{objectEmoji(slug, emoji)}</span>;
}
