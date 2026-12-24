import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMe } from "../data/api";
import BackHomeLink from "../components/BackHomeLink";

const STATS = [
  { label: "Stars earned", value: "12 ⭐" },
  { label: "Drawing sessions", value: "Getting started" },
  { label: "Current learner", value: "User-00" },
];

export default function ParentDashboardPage() {
  const [me, setMe] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchMe()
      .then((data) => alive && setMe(data))
      .catch(() => { });
    return () => { alive = false; };
  }, []);

  return (
    <main className="page-content inner-page">
      <BackHomeLink />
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

      {me?.child_email && (
        <section className="dashboard-card parent-link-card" aria-label="Linked child account">
          <h2>Linked child account</h2>
          <p>
            You're following <strong>{me.child_email}</strong>. Ask your child to sign in
            with this email so their drawings and sketches appear on their account.
          </p>
        </section>
      )}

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
