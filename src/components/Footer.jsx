import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-brand">
        <Logo className="footer-mark" />
        <div>
          <strong>Fruit Sketch</strong>
          <p>Draw, learn, and explore — one fruit at a time.</p>
        </div>
      </div>
      <nav className="footer-links" aria-label="Footer">
        <Link to="/fruits">Fruit Library</Link>
        <Link to="/design">New Design</Link>
        <Link to="/about">About Us</Link>
        <Link to="/contact">Contact Us</Link>
        <Link to="/contribute" className="footer-contribute-link">Contribute</Link>
      </nav>
      <p className="footer-copy">© {new Date().getFullYear()} Fruit Sketch. Made for young artists.</p>
    </footer>
  );
}
