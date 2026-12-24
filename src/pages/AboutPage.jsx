import { Link } from "react-router-dom";
import { BullseyeIcon, ShieldIcon, StarIcon } from "../components/Icons";
import BackHomeLink from "../components/BackHomeLink";

export default function AboutPage() {
  const steps = [
    {
      step: "Step 1",
      title: "Choose your mode",
      text: "Pick Training to draw along with a picture, Test to draw from memory, or Surprise to get a mystery fruit.",
    },
    {
      step: "Step 2",
      title: "Pick a fruit",
      text: "Browse the fruit library and choose the one you would like to sketch today.",
    },
    {
      step: "Step 3",
      title: "Start drawing",
      text: "Use the drawing tools — brush, eraser, and colour palette — to sketch the fruit on your canvas.",
    },
    {
      step: "Step 4",
      title: "Submit your drawing",
      text: "Happy with your sketch? Submit it and add it to your collection of drawings.",
    },
  ];

  const values = [
    { Icon: BullseyeIcon, title: "Learn by doing", text: "Every drawing builds observation and fine-motor skills." },
    { Icon: ShieldIcon, title: "Safe for kids", text: "A closed space with no ads and no outside links." },
    { Icon: StarIcon, title: "Growth at your pace", text: "No scores or pressure — children progress at their own rhythm." },
  ];

  return (
    <main className="page-content inner-page">
      <BackHomeLink />
      <section className="page-intro">
        <p className="eyebrow">LEARN THROUGH DRAWING</p>
        <h1>About Us</h1>
        <p>Fruit Sketch is a calm, structured drawing space where children learn to observe, practice, and create — one fruit at a time.</p>
      </section>

      <section className="about-section" aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className="about-steps">
          {steps.map((item) => (
            <li className="about-step" key={item.step}>
              <span className="about-step-label">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="about-section" aria-labelledby="values-title">
        <h2 id="values-title">What we stand for</h2>
        <div className="about-values">
          {values.map((value) => (
            <article className="about-value" key={value.title}>
              <span className="about-value-icon" aria-hidden="true"><value.Icon /></span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-cta">
        <h2>Ready to start?</h2>
        <p>Open a new drawing and sketch your first fruit in under a minute.</p>
        <div className="about-cta-actions">
          <Link to="/" className="button button-light">Start drawing</Link>
          <Link to="/fruits" className="button button-outline-light">Browse fruits</Link>
        </div>
      </section>
    </main>
  );
}
