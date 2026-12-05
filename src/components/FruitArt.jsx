// Clean, professional fruit illustrations — minimal line-art style, consistent
// 96x96 grid, muted palette. Used as UI references instead of raw dataset crops.

const wrap = { viewBox: "0 0 96 96", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" };

export function AppleArt() {
  return (
    <svg {...wrap}>
      <path d="M48 30c-14-6-26 2-26 17 0 15 10 27 18 27 3 0 5-1 8-1s5 1 8 1c8 0 18-12 18-27 0-15-12-23-26-17z" fill="#d94f3d" />
      <path d="M48 30c-4-8-12-10-16-8" fill="none" stroke="#6b4f3a" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 28c2-8 8-11 14-11-1 8-6 12-14 11z" fill="#5f8f4e" />
      <path d="M32 42c-4 2-6 6-6 10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

export function BananaArt() {
  return (
    <svg {...wrap}>
      <path d="M30 22c-4 20 8 40 30 44 8 2 14 0 16-4-2 8-14 12-26 8C28 64 18 42 24 22c1-3 7-3 6 0z" fill="#e8b830" />
      <path d="M30 22c2-4 7-4 8 0l-4 4z" fill="#7a5a2e" />
      <path d="M36 36c0 10 8 20 20 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}

export function BlackberryArt() {
  return (
    <svg {...wrap}>
      <g fill="#4a3a5e">
        <circle cx="48" cy="38" r="9" />
        <circle cx="38" cy="48" r="9" />
        <circle cx="58" cy="48" r="9" />
        <circle cx="43" cy="58" r="9" />
        <circle cx="53" cy="58" r="9" />
        <circle cx="48" cy="67" r="8" />
      </g>
      <path d="M46 28c1-6 6-9 11-9-1 6-5 9-11 9z" fill="#5f8f4e" />
      <circle cx="44" cy="35" r="2.5" fill="#fff" opacity="0.25" />
    </svg>
  );
}

export function BlueberryArt() {
  return (
    <svg {...wrap}>
      <circle cx="48" cy="52" r="22" fill="#4d6f94" />
      <path d="M40 40l8-6 8 6-4 5h-8z" fill="#33475e" />
      <circle cx="41" cy="46" r="6" fill="#fff" opacity="0.25" />
    </svg>
  );
}

export function GrapesArt() {
  return (
    <svg {...wrap}>
      <g fill="#7a4a7e">
        <circle cx="40" cy="40" r="9" />
        <circle cx="56" cy="40" r="9" />
        <circle cx="32" cy="54" r="9" />
        <circle cx="48" cy="54" r="9" />
        <circle cx="64" cy="54" r="9" />
        <circle cx="40" cy="67" r="9" />
        <circle cx="56" cy="67" r="9" />
        <circle cx="48" cy="78" r="8" />
      </g>
      <path d="M47 28c2-8 9-11 15-10-2 8-8 11-15 10z" fill="#5f8f4e" />
      <circle cx="37" cy="37" r="2.5" fill="#fff" opacity="0.25" />
    </svg>
  );
}

export function PearArt() {
  return (
    <svg {...wrap}>
      <path d="M48 26c6 0 8 8 9 15 1 10 11 10 11 21 0 11-9 18-20 18s-20-7-20-18c0-11 10-11 11-21 1-7 3-15 9-15z" fill="#a4b45a" />
      <path d="M49 24c1-6 5-9 10-9 0 6-4 9-10 9z" fill="#6b4f3a" />
      <circle cx="41" cy="46" r="5" fill="#fff" opacity="0.25" />
    </svg>
  );
}

export function PineappleArt() {
  return (
    <svg {...wrap}>
      <g fill="#5f8f4e">
        <path d="M48 34 40 14l10 12 2-16 2 16 10-12z" />
      </g>
      <ellipse cx="48" cy="60" rx="18" ry="22" fill="#d9a23c" />
      <path d="M36 50h24M34 60h28M36 70h24M42 42l-4 38M48 40v42M54 42l4 38" stroke="#b07f2a" strokeWidth="1.6" fill="none" />
    </svg>
  );
}

export function StrawberryArt() {
  return (
    <svg {...wrap}>
      <path d="M48 34c13 0 22 8 22 18 0 14-13 26-22 26s-22-12-22-26c0-10 9-18 22-18z" fill="#cf4a5e" />
      <path d="M38 32h20l-10 8z" fill="#5f8f4e" />
      <g fill="#fff" opacity="0.55">
        <circle cx="41" cy="46" r="1.8" />
        <circle cx="55" cy="46" r="1.8" />
        <circle cx="48" cy="54" r="1.8" />
        <circle cx="42" cy="62" r="1.8" />
        <circle cx="54" cy="62" r="1.8" />
      </g>
    </svg>
  );
}

export function WatermelonArt() {
  return (
    <svg {...wrap}>
      <path d="M22 60a26 26 0 0 1 52 0z" fill="#d94f5c" />
      <path d="M22 60a26 26 0 0 1 52 0" fill="none" stroke="#5f8f4e" strokeWidth="5" />
      <g fill="#f4efe6">
        <circle cx="36" cy="50" r="2" />
        <circle cx="48" cy="42" r="2" />
        <circle cx="60" cy="50" r="2" />
        <circle cx="42" cy="57" r="2" />
        <circle cx="54" cy="57" r="2" />
      </g>
    </svg>
  );
}

const ART = {
  apple: AppleArt,
  banana: BananaArt,
  blackberry: BlackberryArt,
  blueberry: BlueberryArt,
  grapes: GrapesArt,
  pear: PearArt,
  pineapple: PineappleArt,
  strawberry: StrawberryArt,
  watermelon: WatermelonArt,
};

export function FruitArt({ id }) {
  const Art = ART[id];
  return Art ? <Art /> : null;
}

export default ART;
