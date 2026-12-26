// Colour fruit pictures, drawn as small SVGs (no image files needed).
const INK = "#33261f";
const leaf = (x, y, r = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0Q10-13 25-6Q15 8 0 0Z" fill="#5aab46"/>`;
const stem = (d) => `<path d="${d}" fill="none" stroke="#7a4a25" stroke-width="4"/>`;
const dots = (points, r, fill, extra = "") =>
  points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`).join("");
const shine = (x, y) =>
  `<ellipse cx="${x}" cy="${y}" rx="4" ry="8" transform="rotate(30 ${x} ${y})" fill="#fff" opacity=".55" stroke="none"/>`;

const bunch = [[46, 34], [62, 31], [76, 38], [39, 49], [55, 48], [71, 52], [47, 64], [63, 66], [55, 80]];

const SHAPES = {
  apple:
    `<path d="M60 30C40 16 18 30 24 58C28 80 44 96 60 87C76 96 92 80 96 58C102 30 80 16 60 30Z" fill="#e5403a"/>` +
    stem("M60 30Q58 16 66 7") + leaf(64, 17, -5) + shine(38, 46),
  banana:
    `<path d="M24 24C22 62 56 88 101 70Q107 76 99 82C58 106 8 76 15 28Q18 20 24 24Z" fill="#ffd93b"/>` +
    `<path d="M19 30C22 66 56 90 101 74" fill="none" stroke-width="2"/>` +
    stem("M19 25L17 13"),
  blackberry:
    dots(bunch, 11, "#3d2352") + dots(bunch.map(([x, y]) => [x - 3, y - 3]), 2.5, "#b79ad0", 'stroke="none"') +
    stem("M60 26L63 8") + leaf(61, 22, -25) + leaf(59, 22, 205),
  blueberry:
    `<circle cx="60" cy="56" r="36" fill="#4a6fd0"/>` +
    `<path d="M60 24L65 33L76 30L70 39L78 46L66 45L60 53L54 45L42 46L50 39L44 30L55 33Z" fill="#2c4691"/>` +
    shine(40, 62),
  grapes: dots(bunch, 11, "#8e4bb5") + stem("M60 24Q58 14 66 6") + leaf(63, 17, -10),
  pear:
    `<path d="M60 16C45 16 48 38 38 50C16 72 30 96 60 94C90 96 104 72 82 50C72 38 75 16 60 16Z" fill="#c3d63c"/>` +
    stem("M60 17Q59 9 66 4") + leaf(63, 11) + shine(42, 70),
  pineapple:
    `<path d="M60 38L34 12L50 22L47 3L60 18L73 3L70 22L86 12Z" fill="#4c9a3f"/>` +
    `<ellipse cx="60" cy="65" rx="28" ry="32" fill="#f6b52b"/>` +
    `<clipPath id="skin"><ellipse cx="60" cy="65" rx="28" ry="32"/></clipPath>` +
    `<path clip-path="url(#skin)" d="M37 47L81 91M33 61L68 96M50 35L87 72M83 47L39 91M87 61L52 96M70 35L33 72" stroke-width="1.5" fill="none"/>`,
  strawberry:
    `<path d="M60 96C36 82 18 60 22 42C26 24 48 24 60 32C72 24 94 24 98 42C102 60 84 82 60 96Z" fill="#ec3b4b"/>` +
    dots([[40, 46], [60, 48], [80, 46], [33, 58], [50, 62], [70, 62], [87, 58], [44, 75], [60, 77], [76, 75], [60, 88]], 2, "#ffe27a", 'stroke="none"') +
    `<path d="M60 34L38 27L52 24L48 12L60 21L72 12L68 24L82 27Z" fill="#5aab46"/>` + stem("M60 21L62 7"),
  watermelon:
    `<path d="M8 36H112C112 70 88 92 60 92C32 92 8 70 8 36Z" fill="#3f9b45"/>` +
    `<path d="M16 36H104C104 64 84 83 60 83C36 83 16 64 16 36Z" fill="#dcefc4" stroke="none"/>` +
    `<path d="M22 36H98C98 60 81 77 60 77C39 77 22 60 22 36Z" fill="#f0495a" stroke="none"/>` +
    dots([[40, 46], [60, 44], [80, 46], [50, 60], [70, 60]], 3, INK),
};

function makeArt(id) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" width="240" height="200" ` +
    `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${SHAPES[id]}</svg>`;
  const src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  const alt = `${id[0].toUpperCase()}${id.slice(1)}`;
  return function Art() {
    return (
      <picture>
        <img src={src} alt={alt} draggable="false" />
      </picture>
    );
  };
}

const ART = Object.fromEntries(Object.keys(SHAPES).map((id) => [id, makeArt(id)]));

export function FruitArt({ id }) {
  const Art = ART[id];
  return Art ? <Art /> : null;
}

export default ART;
