import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProfile } from "../data/api";
import { DRAWING_MODES } from "../data/fruits";
import { FRUIT_META } from "../ml/fruitPredictor";
import BackHomeLink from "../components/BackHomeLink";
import { FruitPhoto } from "../components/FruitArt";
import StrokesPreview from "../components/StrokesPreview";

const MODE_LABELS = Object.fromEntries(DRAWING_MODES.map((m) => [m.id, m.label]));
const MODE_EMOJI = Object.fromEntries(DRAWING_MODES.map((m) => [m.id, m.emoji]));

function UsageBar({ mode, used, limit }) {
  const unlimited = limit === null || limit === undefined;
  const remaining = unlimited ? null : Math.max(0, limit - used);
  const pct = unlimited ? 100 : Math.min(100, (used / limit) * 100);
  return (
    <div className={`usage-row${!unlimited && remaining === 0 ? " is-full" : ""}`}>
      <div className="usage-row-head">
        <strong>{MODE_EMOJI[mode]} {MODE_LABELS[mode]} mode</strong>
        <span>{unlimited ? `${used} drawn · ♾ Unlimited` : `${used} / ${limit} used · ${remaining} left`}</span>
      </div>
      <div className="usage-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TrendBanner({ improvement }) {
  if (!improvement || improvement.total_practice === 0) return null;

  const { trend, delta, current_level } = improvement;
  const copy = trend === "improving"
    ? {
      cls: "is-improving",
      icon: "📈",
      title: `Improving! (+${delta}% growth)`,
      text: "Your drawings are getting better and better — awesome progress! Keep practicing to level up even more.",
    }
    : trend === "steady"
      ? {
        cls: "is-steady",
        icon: "⭐",
        title: "Steady progress!",
        text: "You're staying super consistent — a little more practice on tricky shapes will boost your score even higher!",
      }
      : trend === "needs_practice"
        ? {
          cls: "is-practice",
          icon: "💪",
          title: "Keep practicing — you've got this!",
          text: "Every artist has warm-up days! Try Training mode with the real fruit photo and watch your score jump back up.",
        }
        : {
          cls: "is-first",
          icon: "🌟",
          title: "First report saved!",
          text: "Submit one more drawing to unlock your improvement graph and see how fast you're leveling up!",
        };

  return (
    <div className={`trend-banner ${copy.cls}`}>
      <span className="trend-icon" aria-hidden="true">{copy.icon}</span>
      <div>
        <strong>{copy.title} · Level: {current_level}</strong>
        <p>{copy.text}</p>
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
          <p>Create an account or sign in to see your drawing level, reports, and progress.</p>
        </section>
        <div className="about-cta-actions">
          <Link to="/login" className="button button-primary">Sign in</Link>
          <Link to="/signup" className="button button-light">Sign up</Link>
        </div>
      </main>
    );
  }

  const { usage } = profile;
  const reports = profile.practice_reports ?? [];
  const improvement = profile.improvement ?? {
    trend: "none",
    delta: 0,
    average_score: 0,
    best_score: 0,
    latest_score: 0,
    total_practice: 0,
    matches: 0,
    current_level: "Beginner",
    by_fruit: [],
  };

  return (
    <main className="page-content inner-page profile-page">
      <BackHomeLink />
      <section className="profile-hero">
        <span className="profile-avatar" aria-hidden="true">{profile.name.slice(0, 1).toUpperCase()}</span>
        <div className="profile-hero-copy">
          <p className="eyebrow">MY DRAWING JOURNEY</p>
          <h1>{profile.name}</h1>
          <p>{profile.email}</p>
          <div className="profile-badges">
            <span className={`role-badge role-${profile.role}`}>{profile.role}</span>
            <span className="level-badge">🏆 {improvement.current_level}</span>
          </div>
        </div>
      </section>

      <TrendBanner improvement={improvement} />

      <section className="profile-stats profile-stats-4" aria-label="Your progress">
        <article className="profile-stat">
          <span>Average score</span>
          <strong>{improvement.total_practice ? `${improvement.average_score}%` : "—"}</strong>
        </article>
        <article className="profile-stat">
          <span>Best score</span>
          <strong>{improvement.total_practice ? `${improvement.best_score}%` : "—"}</strong>
        </article>
        <article className="profile-stat">
          <span>Correct matches</span>
          <strong>{improvement.matches} / {improvement.total_practice}</strong>
        </article>
        <article className="profile-stat">
          <span>Dataset sketches</span>
          <strong>{profile.contributions.total}</strong>
        </article>
      </section>

      {reports.length > 0 && (
        <section className="profile-progress-section" aria-labelledby="progress-heading">
          <h2 id="progress-heading">Score progression</h2>
          <p className="contribute-explain">Every submitted drawing builds your chart so you can see yourself improving.</p>
          <div className="score-chart" role="img" aria-label="Drawing score progression chart">
            {reports.slice(-12).map((r, i) => (
              <div key={r.id || i} className="score-bar-col">
                <span className="score-bar-val">{r.confidence}%</span>
                <div className="score-bar-shell">
                  <span
                    className={`score-bar-fill tier-${r.tier || "practice"}`}
                    style={{ height: `${Math.max(8, r.confidence)}%` }}
                    title={`${r.predicted_label || r.target_fruit} — ${r.confidence}% (${r.rating})`}
                  />
                </div>
                <span className="score-bar-label">
                  <FruitPhoto id={r.target_fruit || r.predicted_fruit} alt="" />
                </span>
              </div>
            ))}
          </div>

          {improvement.by_fruit?.length > 0 && (
            <div className="fruit-progress-grid">
              {improvement.by_fruit.map((item) => (
                <div key={item.fruit} className="fruit-progress-card">
                  <span className="fruit-progress-photo">
                    <FruitPhoto id={item.fruit} alt={FRUIT_META[item.fruit]?.label || item.fruit} />
                  </span>
                  <span className="fruit-progress-name">
                    {FRUIT_META[item.fruit]?.label || item.fruit}
                  </span>
                  <span className="fruit-progress-scores">
                    {item.attempts > 1 ? `${item.first_score}% → ${item.latest_score}%` : `${item.latest_score}%`}
                  </span>
                  <span className={`delta-pill${item.delta > 0 ? " is-up" : item.delta < 0 ? " is-down" : ""}`}>
                    {item.attempts > 1
                      ? item.delta > 0
                        ? `▲ +${item.delta}%`
                        : item.delta < 0
                          ? `▼ ${item.delta}%`
                          : "— Steady"
                      : `Best ${item.best_score}%`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {reports.length > 0 && (
        <section className="profile-reports-section" aria-labelledby="reports-heading">
          <h2 id="reports-heading">My submitted drawings &amp; reports</h2>
          <p className="contribute-explain">{reports.length} drawing{reports.length === 1 ? "" : "s"} analyzed and saved.</p>
          <ul className="report-gallery">
            {[...reports].reverse().map((r) => (
              <li key={r.id} className={`report-card tier-${r.tier || "practice"}`}>
                <div className="report-thumb">
                  {r.image_url ? (
                    <img src={r.image_url} alt={`${r.target_fruit || r.predicted_fruit} drawing`} loading="lazy" />
                  ) : r.strokes?.length ? (
                    <StrokesPreview strokes={r.strokes} title={`${r.target_fruit || r.predicted_fruit} drawing`} />
                  ) : (
                    <FruitPhoto id={r.predicted_fruit || r.target_fruit} alt={r.predicted_label || "Fruit"} />
                  )}
                </div>
                <div className="report-body">
                  <div className="report-head">
                    <strong className="report-title">
                      <span className="report-title-photo">
                        <FruitPhoto id={r.predicted_fruit || r.target_fruit} alt="" />
                      </span>
                      {r.predicted_label || r.predicted_fruit}
                    </strong>
                    <span className="report-score">{r.confidence}%</span>
                  </div>
                  <div className="report-pills">
                    <span className={`prediction-rating tier-${r.tier || "practice"}`}>{r.rating}</span>
                    <span className="level-pill-sm">{r.level}</span>
                    <span className={`color-badge${r.is_colorful ? " is-colorful" : " is-sketch"}`}>
                      {r.is_colorful ? "🌈 Colorful" : "✏️ Sketch"}
                    </span>
                  </div>
                  {r.target_fruit && (
                    <small className="report-target">
                      Target: {FRUIT_META[r.target_fruit]?.label || r.target_fruit} ({r.mode} mode)
                      {r.matched_target ? " · ✅ Matched!" : ""}
                    </small>
                  )}
                  {r.message && <p className="report-message">{r.message}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="profile-usage" aria-labelledby="usage-heading">
        <h2 id="usage-heading">Drawing allowance</h2>
        <p className="contribute-explain">
          {usage.unlimited || usage.limits?.practice === null
            ? "Draw as many times as you like — every sketch, score and level is tracked on this page automatically."
            : `Every account gets ${usage.limits.practice} drawings in each mode. Your progress and reports are saved automatically.`}
        </p>
        {Object.keys(usage.used).map((mode) => (
          <UsageBar key={mode} mode={mode} used={usage.used[mode]} limit={usage.limits[mode]} />
        ))}
      </section>

      {profile.sketches?.length > 0 && (
        <section className="profile-sketches" aria-labelledby="sketches-heading">
          <h2 id="sketches-heading">My contributed dataset sketches</h2>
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
        <Link to="/" className="button button-primary">Start a new drawing 🎨</Link>
        <Link to="/choose" className="button button-light">Draw or contribute</Link>
        <button type="button" className="button button-ghost" onClick={onSignOut}>Log out</button>
      </section>
    </main>
  );
}
