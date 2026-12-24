import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProfile } from "../data/api";
import { DRAWING_MODES } from "../data/fruits";
import BackHomeLink from "../components/BackHomeLink";

const MODE_LABELS = Object.fromEntries(DRAWING_MODES.map((m) => [m.id, m.label]));
const MODE_EMOJI = Object.fromEntries(DRAWING_MODES.map((m) => [m.id, m.emoji]));

function UsageBar({ mode, used, limit }) {
  const remaining = Math.max(0, limit - used);
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className={`usage-row${remaining === 0 ? " is-full" : ""}`}>
      <div className="usage-row-head">
        <strong>{MODE_EMOJI[mode]} {MODE_LABELS[mode]} mode</strong>
        <span>{used} / {limit} used · {remaining} left</span>
      </div>
      <div className="usage-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ProfilePage({ onSignOut }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetchProfile()
      .then((data) => alive && setProfile(data))
      .catch((err) => alive && setError(err.message));
    return () => { alive = false; };
  }, []);

  if (error) {
    return (
      <main className="page-content inner-page">
        <BackHomeLink />
        <section className="page-intro">
          <p className="eyebrow">MY ACCOUNT</p>
          <h1>Profile</h1>
          <p>We couldn’t load your profile right now ({error}).</p>
        </section>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="page-content inner-page">
        <p className="contribute-empty">Loading your profile…</p>
      </main>
    );
  }

  if (!profile.signedIn) {
    return (
      <main className="page-content inner-page">
        <BackHomeLink />
        <section className="page-intro">
          <p className="eyebrow">MY ACCOUNT</p>
          <h1>You’re not signed in</h1>
          <p>Create an account or sign in to see your profile and drawing allowance.</p>
        </section>
        <div className="about-cta-actions">
          <Link to="/login" className="button button-primary">Sign in</Link>
          <Link to="/signup" className="button button-light">Sign up</Link>
        </div>
      </main>
    );
  }

  const { usage } = profile;

  return (
    <main className="page-content inner-page profile-page">
      <BackHomeLink />
      <section className="profile-hero">
        <span className="profile-avatar" aria-hidden="true">{profile.name.slice(0, 1).toUpperCase()}</span>
        <div className="profile-hero-copy">
          <p className="eyebrow">MY ACCOUNT</p>
          <h1>{profile.name}</h1>
          <p>{profile.email}</p>
          <span className={`role-badge role-${profile.role}`}>{profile.role}</span>
        </div>
      </section>

      <section className="profile-stats" aria-label="Your progress">
        <article className="profile-stat">
          <span>Sketches contributed</span>
          <strong>{profile.contributions.total}</strong>
        </article>
        <article className="profile-stat">
          <span>Datasets completed</span>
          <strong>{profile.contributions.datasets}</strong>
        </article>
        <article className="profile-stat">
          <span>Account type</span>
          <strong>{profile.role === "admin" ? "Admin" : profile.role === "parent" ? "Parent" : "Artist"}</strong>
        </article>
      </section>

      <section className="profile-usage" aria-labelledby="usage-heading">
        <h2 id="usage-heading">Drawing allowance</h2>
        <p className="contribute-explain">
          Every account gets {usage.limits.practice} drawings in each mode. Your progress is saved to your account.
        </p>
        {Object.keys(usage.used).map((mode) => (
          <UsageBar key={mode} mode={mode} used={usage.used[mode]} limit={usage.limits[mode]} />
        ))}
      </section>

      {profile.sketches?.length > 0 && (
        <section className="profile-sketches" aria-labelledby="sketches-heading">
          <h2 id="sketches-heading">My contributed sketches</h2>
          <p className="contribute-explain">{profile.sketches.length} sketch{profile.sketches.length === 1 ? "" : "es"} added to the dataset.</p>
          <ul className="sketch-gallery">
            {[...profile.sketches].reverse().map((sketch) => (
              <li key={sketch.id} className="sketch-tile">
                <img src={sketch.image_url} alt={`${sketch.object_slug} sketch`} loading="lazy" />
                <span>{sketch.object_slug.replace(/-/g, " ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="profile-actions">
        <Link to="/choose" className="button button-primary">Draw or contribute</Link>
        <Link to="/profile" className="button button-light">Refresh profile</Link>
        <button type="button" className="button button-ghost" onClick={onSignOut}>Log out</button>
      </section>
    </main>
  );
}
