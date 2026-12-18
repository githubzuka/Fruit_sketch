// Brand mark used in the header, auth page and footer.
// Uses the extracted apple sketch (same asset as the fruit art) so the logo
// is consistent with the rest of the UI — no duplicated inline SVG.

import appleWebp from "../assets/fruits/apple.webp";
import applePng from "../assets/fruits/apple.png";

export default function Logo({ className = "" }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <picture>
        <source type="image/webp" srcSet={appleWebp} />
        <img src={applePng} alt="" loading="eager" decoding="async" draggable="false" />
      </picture>
    </span>
  );
}
