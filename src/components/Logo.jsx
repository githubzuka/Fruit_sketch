// Brand mark used in the header, auth page and footer.
// Uses the same apple icon as the fruit cards.

import apple from "../assets/fruit_icons/apple.svg";

export default function Logo({ className = "" }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <picture>
        <img src={apple} alt="" loading="eager" decoding="async" draggable="false" />
      </picture>
    </span>
  );
}
