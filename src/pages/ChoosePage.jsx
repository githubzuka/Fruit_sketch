import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProfile } from "../data/api";
import BackHomeLink from "../components/BackHomeLink";

/**
 * Post-login landing: a signed-in user chooses whether to draw in a mode
 * (Training / Test / Surprise) or contribute sketches to the dataset.
 */
export default function ChoosePage() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchProfile()
      .then((data) => alive && setProfile(data))
      .catch(() => { });
    return () => { alive = false; };
  }, []);

  const usage = profile?.usage;
  const name = profile?.name;

  return (
    <main className="page-content inner-page choose-page">
      <BackHomeLink />
      <section className="page-intro choose-intro">
        <p className="eyebrow">WELCOME{name ? `, ${name.toUpperCase()}` : ""}</p>
        <h1>What would you like to do today?</h1>
        <p>Pick a drawing mode to practice, or contribute a sketch to the community dataset.</p>
      </section>

      <div className="choose-grid">
        <Link to="/" state={{ pickMode: true }} className="choose-card choose-card-draw">
          <span className="choose-emoji" aria-hidden="true">🎨</span>
          <h2>Draw a fruit</h2>
          <p>Choose Training, Test or Surprise mode and sketch a fruit on the canvas.</p>
          {usage && (
            <ul className="choose-usage">
              <li>Training · {usage.remaining.practice == null ? "unlimited" : `${usage.remaining.practice} left`}</li>
              <li>Test · {usage.remaining.test == null ? "unlimited" : `${usage.remaining.test} left`}</li>
              <li>Surprise · {usage.remaining.bonus == null ? "unlimited" : `${usage.remaining.bonus} left`}</li>
            </ul>
          )}
          <span className="choose-cta">Start drawing →</span>
        </Link>

        <Link to="/contribute" className="choose-card choose-card-contribute">
          <span className="choose-emoji" aria-hidden="true">✏️</span>
          <h2>Contribute sketches</h2>
          <p>Draw objects and help grow the dataset — 5 sketches of one object = 1 dataset.</p>
          {profile?.contributions && (
            <ul className="choose-usage">
              <li>Sketches contributed · {profile.contributions.total}</li>
              <li>Datasets completed · {profile.contributions.datasets}</li>
            </ul>
          )}
          <span className="choose-cta">Start contributing →</span>
        </Link>
      </div>

      <section className="choose-links">
        <Link to="/profile" className="button button-light">My profile</Link>
        <Link to="/fruits" className="button button-light">Browse fruit library</Link>
      </section>
    </main>
  );
}
