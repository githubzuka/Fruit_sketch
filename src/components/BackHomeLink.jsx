import { Link } from "react-router-dom";

// Consistent "Back to home" pill used on every inner page.
export default function BackHomeLink({ label = "Back to home", className = "" }) {
  return (
    <Link to="/" className={`back-home-link${className ? ` ${className}` : ""}`}>
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
