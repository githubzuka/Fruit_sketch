// Drawn fruit icons: one distinct SVG per fruit (src/assets/fruit_icons).
const ICONS = import.meta.glob("../assets/fruit_icons/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

export const fruitIconUrl = (id) => ICONS[`../assets/fruit_icons/${id}.svg`] ?? null;

export default function FruitIcon({ id, alt = "" }) {
  const src = fruitIconUrl(id);
  return src ? <img className="fruit-icon" src={src} alt={alt} draggable="false" /> : null;
}
