import { Link } from "react-router-dom";
import { EnvelopeIcon, InfoIcon, BrushIcon } from "../components/Icons";
import BackHomeLink from "../components/BackHomeLink";

export default function ContactPage() {
  return (
    <main className="page-content inner-page">
      <BackHomeLink />
      <section className="page-intro">
        <p className="eyebrow">WE WOULD LOVE TO HEAR FROM YOU</p>
        <h1>Contact Us</h1>
        <p>
          Questions, feedback, or a fruit you would love to see added? We read every message
          and use it to make FruitSketch better for young artists.
        </p>
      </section>

      <section className="contact-grid" aria-label="Ways to get in touch">
        <article className="contact-card">
          <span className="contact-icon" aria-hidden="true"><EnvelopeIcon /></span>
          <h2>Email us</h2>
          <p>
            Send suggestions, bug reports, or kind words to{" "}
            <a href="mailto:hello@fruitsketch.app">hello@fruitsketch.app</a> — we usually reply
            within two working days.
          </p>
        </article>
        <article className="contact-card">
          <span className="contact-icon" aria-hidden="true"><InfoIcon /></span>
          <h2>Account help</h2>
          <p>
            Sign-in, passwords, and account options live in the profile menu at the top of any
            page. You can also <Link to="/login">sign in</Link> or{" "}
            <Link to="/signup">create an account</Link> directly.
          </p>
        </article>
        <article className="contact-card">
          <span className="contact-icon" aria-hidden="true"><BrushIcon /></span>
          <h2>Contribute a sketch</h2>
          <p>
            Want your drawings to help train the dataset? Head over to the{" "}
            <Link to="/contribute">Contribute page</Link> and start sketching objects.
          </p>
        </article>
      </section>

      <section className="contact-cta">
        <h2>Prefer to just start drawing?</h2>
        <p>The canvas is always one tap away — no account needed to practice.</p>
        <Link to="/" className="button button-primary">Open the drawing canvas</Link>
      </section>
    </main>
  );
}
