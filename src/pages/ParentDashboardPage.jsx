import { Link } from "react-router-dom";

const STATS = [
  { label: "Stars earned", value: "12 ⭐" },
  { label: "Drawing sessions", value: "Getting started" },
  { label: "Current learner", value: "User-00" },
];

export default function ParentDashboardPage() {
  return (
    <main className="page-content inner-page">
      <section className="page-intro">
        <p className="eyebrow">A LITTLE PROGRESS, EVERY DAY</p>
        <div className="page-intro-row">
          <div>
            <h1>Parent dashboard</h1>
            <p>A calm place to see what your young artist is up to.</p>
          </div>
          <Link to="/" className="button button-primary">Back to drawing</Link>
        </div>
      </section>

      <section className="dashboard-grid" aria-label="Learning overview">
        {STATS.map((stat) => (
          <article className="dashboard-stat" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </section>

      <section className="dashboard-card">
        <h2>Make something together</h2>
        <p>
          Choose a fruit, try a few colors, and celebrate every finished drawing.
          When the drawing is ready, submit it to see a confirmation.
        </p>
      </section>
    </main>
  );
}
