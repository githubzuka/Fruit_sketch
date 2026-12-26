import { Link } from "react-router-dom";
import { BullseyeIcon, ShieldIcon, StarIcon } from "../components/Icons";
import BackHomeLink from "../components/BackHomeLink";

export default function AboutPage() {
  const steps = [
    {
      step: "Step 1",
      title: "Choose your learning mode",
      text: "Pick Training to follow a real colorful fruit photo with step-by-step tips, Test to draw from memory, or Surprise for a fun mystery challenge.",
    },
    {
      step: "Step 2",
      title: "Pick a real colorful fruit",
      text: "Browse vibrant real fruit pictures — from juicy apples and bananas to watermelons — and pick the one you want to learn today.",
    },
    {
      step: "Step 3",
      title: "Draw with fun kid-friendly tools",
      text: "Use Pencil, Brush, Crayon, Marker, Glow Highlighter, Rainbow, Glitter, Spray, Eraser, and bright colors to bring your fruit to life!",
    },
    {
      step: "Step 4",
      title: "Submit, get your level & grow",
      text: "Click Submit to get instant AI feedback on your drawing (colored or sketch!), earn your Drawing Level, save reports to your profile, and track how much you improve!",
    },
  ];

  const values = [
    { Icon: BullseyeIcon, title: "Learn step by step", text: "Simple drawing tips and real fruit references build confidence and skill." },
    { Icon: ShieldIcon, title: "Safe & kid-friendly", text: "A cheerful, distraction-free creative space with no ads or outside links." },
    { Icon: StarIcon, title: "Track your improvement", text: "Every submitted drawing saves with a friendly report so you can watch your level grow!" },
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
