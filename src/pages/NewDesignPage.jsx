import { Link } from "react-router-dom";
import { FRUITS } from "../data/fruits";

export default function NewDesignPage() {
  return (
    <main className="page-content inner-page">
      <section className="page-intro">
        <p className="eyebrow">A FRESH PAGE, A FRESH IDEA</p>
        <div className="page-intro-row">
          <div>
            <h1>Start a new design</h1>
            <p>Choose a little inspiration or begin with a blank canvas.</p>
          </div>
          <Link to="/" className="button button-primary">＋ Start from blank</Link>
        </div>
      </section>

      <section className="template-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DRAWING STARTERS</p>
            <h2>Choose a fruit to sketch</h2>
          </div>
          <Link to="/fruits" className="text-link">See all fruits <span aria-hidden="true">→</span></Link>
        </div>
        <div className="template-grid">
          {FRUITS.map((fruit) => (
            <Link
              key={fruit.id}
              to="/"
              state={{ fruit: fruit.name }}
              className={`template-card tone-${fruit.tone}`}
            >
              <span className="template-tag">Drawing starter</span>
              <span className="template-illustration">
                <fruit.Art />
              </span>
              <span className="template-name">{fruit.name}</span>
              <span className="template-link">Open canvas <span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="design-tip">
        <span className="tip-icon" aria-hidden="true">✦</span>
        <div>
          <h2>Make it yours</h2>
          <p>Use the pen, pick your favorite color, and save your finished sketch as a PNG.</p>
        </div>
        <Link to="/" className="text-link">Open canvas <span aria-hidden="true">→</span></Link>
      </section>
    </main>
  );
}
