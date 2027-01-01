import FruitIcon from "../components/FruitIcon";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAdminOverview,
  deleteAdminUser,
  fetchAdminUser,
  featureContributor,
  featureImage,
} from "../data/api";
import { FRUIT_META } from "../ml/fruitPredictor";
import BackHomeLink from "../components/BackHomeLink";

const TABS = [
  { id: "overview", label: "📊 Overview" },
  { id: "users", label: "👥 Users" },
  { id: "explore", label: "🔍 Explore" },
  { id: "uploads", label: "🖼️ Uploads" },
  { id: "contributions", label: "🏆 Contributions" },
];

const MODE_META = {
  practice: { label: "Training", emoji: "🖼️" },
  test: { label: "Test", emoji: "🧠" },
  bonus: { label: "Surprise", emoji: "🎁" },
};

const TOOL_LABELS = {
  pen: "✏️ Pencil",
  brush: "🖌️ Brush",
  crayon: "🖍️ Crayon",
  marker: "🖊️ Marker",
  highlighter: "✨ Glow",
  rainbow: "🌈 Rainbow",
  glitter: "💎 Glitter",
  spray: "💨 Spray",
  eraser: "🧽 Eraser",
};

const safeArray = (val) => (Array.isArray(val) ? val : []);
const safeObj = (val) => (val && typeof val === "object" ? val : {});

function normalizeUser(u = {}) {
  const contrib = safeObj(u.contributions);
  const usage = safeObj(u.usage);
  return {
    name: u.name || u.email || "Unknown",
    email: u.email || "",
    role: u.role || "user",
    child_email: u.child_email || null,
    parent_emails: safeArray(u.parent_emails),
    joined: u.joined || null,
    last_active: u.last_active || u.joined || null,
    usage: {
      practice: Number(usage.practice || 0),
      test: Number(usage.test || 0),
      bonus: Number(usage.bonus || 0),
      total: Number(usage.total || 0),
    },
    favorite_mode: u.favorite_mode || null,
    practice_count: Number(u.practice_count || 0),
    avg_score: Number(u.avg_score || 0),
    best_score: Number(u.best_score || 0),
    latest_score: Number(u.latest_score || 0),
    matches: Number(u.matches || 0),
    match_rate: Number(u.match_rate || 0),
    current_level: u.current_level || "Beginner",
    trend: u.trend || "none",
    delta: Number(u.delta || 0),
    most_drawn_fruit: u.most_drawn_fruit || null,
    most_used_tool: u.most_used_tool || null,
    colorful_count: Number(u.colorful_count || 0),
    sketch_count: Number(u.sketch_count || 0),
    tools_used: safeObj(u.tools_used),
    colors_used: safeObj(u.colors_used),
    fruit_counts: safeObj(u.fruit_counts),
    contributions: {
      total: Number(contrib.total || 0),
      datasets: Number(contrib.datasets || 0),
      by_object: safeObj(contrib.by_object),
    },
    featured_contributor: Boolean(u.featured_contributor),
  };
}

function normalizeOverview(raw = {}) {
  const rawUsers = safeArray(raw.users).map(normalizeUser);
  const rawUploads = safeArray(raw.uploads);
  const rawContribs = safeArray(raw.contributions);
  const t = safeObj(raw.totals);
  const isLegacy = !raw.analytics;

  // Fill contribution totals for users if coming from a legacy Flask response
  const contribByName = new Map(rawContribs.map((c) => [c.name, c]));
  const users = rawUsers.map((u) => {
    if (!isLegacy) return u;
    const c = contribByName.get(u.name);
    if (!c) return u;
    return {
      ...u,
      contributions: {
        total: Number(c.total || 0),
        datasets: Number(c.datasets || 0),
        by_object: safeObj(c.by_object),
      },
      featured_contributor: Boolean(c.featured),
    };
  });

  // Build basic object progress from uploads if legacy backend hasn't restarted
  let analytics = raw.analytics ? safeObj(raw.analytics) : null;
  if (!analytics) {
    const objMap = new Map();
    for (const up of rawUploads) {
      const slug = String(up.object || "other").toLowerCase();
      const entry = objMap.get(slug) || { slug, name: slug.replace(/-/g, " "), emoji: "🎨", count: 0, users: new Map() };
      entry.count += 1;
      const uKey = up.contributor_email || up.contributor || "unknown";
      const uEntry = entry.users.get(uKey) || { name: up.contributor || uKey, email: up.contributor_email || "", count: 0 };
      uEntry.count += 1;
      entry.users.set(uKey, uEntry);
      objMap.set(slug, entry);
    }
    const objectsProgress = [...objMap.values()]
      .map((o) => ({
        slug: o.slug,
        name: o.name.charAt(0).toUpperCase() + o.name.slice(1),
        emoji: o.emoji,
        count: o.count,
        goal: 5,
        pct: Math.min(100, Math.round((o.count / 5) * 100)),
        complete: o.count >= 5,
        users: [...o.users.values()].sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => b.count - a.count);

    analytics = {
      modes: ["practice", "test", "bonus"].map((m) => ({
        mode: m,
        label: MODE_META[m].label,
        count: 0,
        pct: 0,
        users: [],
      })),
      fruits: [],
      tools: [],
      colors: [],
      color_split: { colorful: 0, sketch: 0 },
      levels: [],
      objects_progress: objectsProgress,
      score_timeline: [],
    };
  }

  return {
    isLegacy,
    totals: {
      users: Number(t.users ?? users.length),
      artists: Number(t.artists ?? users.filter((u) => u.role === "user").length),
      parents: Number(t.parents ?? users.filter((u) => u.role === "parent").length),
      admins: Number(t.admins ?? users.filter((u) => u.role === "admin").length),
      active_users: Number(t.active_users ?? users.filter((u) => u.practice_count > 0 || u.contributions.total > 0).length),
      uploads: Number(t.uploads ?? rawUploads.length),
      practice_drawings: Number(t.practice_drawings ?? 0),
      objects: Number(t.objects ?? safeArray(analytics.objects_progress).length),
      completed_datasets: Number(t.completed_datasets ?? rawContribs.reduce((s, c) => s + Number(c.datasets || 0), 0)),
      avg_score: Number(t.avg_score ?? 0),
      match_rate: Number(t.match_rate ?? 0),
      colorful_count: Number(t.colorful_count ?? 0),
      sketch_count: Number(t.sketch_count ?? 0),
    },
    users,
    uploads: rawUploads,
    contributions: rawContribs.map((c) => {
      const matched = users.find((u) => u.name === c.name);
      return {
        ...c,
        email: c.email || matched?.email || "",
        total: Number(c.total || 0),
        datasets: Number(c.datasets || 0),
        featured: Boolean(c.featured),
      };
    }),
    analytics,
    recent_activity: safeArray(raw.recent_activity),
  };
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function fmtRelative(iso) {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return "—";
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `${days}d ago`;
  return fmtDate(iso);
}

function fruitLabel(slug) {
  const key = String(slug || "").toLowerCase();
  const meta = FRUIT_META[key];
  return meta ? meta.label : key ? key.replace(/-/g, " ") : "—";
}

function toolLabel(tool) {
  const key = String(tool || "").toLowerCase();
  return TOOL_LABELS[key] || key || "—";
}

function ProgressRow({ label, sub, value, max, pct, tone = "indigo", onClick = null }) {
  const width = typeof pct === "number" ? pct : max > 0 ? Math.round((value / max) * 100) : 0;
  const content = (
    <>
      <div className="adm-prog-head">
        <span className="adm-prog-label">{label}</span>
        <span className="adm-prog-meta">
          {sub ? <small>{sub}</small> : null}
          <strong>{typeof value === "string" ? value : `${value} (${width}%)`}</strong>
        </span>
      </div>
      <div className="adm-prog-track" aria-hidden="true">
        <span className={`adm-prog-fill tone-${tone}`} style={{ width: `${Math.max(value ? 3 : 0, Math.min(100, width))}%` }} />
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="adm-prog-row is-clickable" onClick={onClick}>
        {content}
      </button>
    );
  }
  return <div className="adm-prog-row">{content}</div>;
}

/* ------------------------------------------------------------------ */
/*  User Detail Slide-Over Drawer                                      */
/* ------------------------------------------------------------------ */

function UserDetailDrawer({
  email,
  canGoBack,
  onBack,
  onClose,
  onSelectUser,
  onToggleFeatureImage,
  busyId,
  onDeleted,
}) {
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const removeUser = () => {
    setDeleting(true);
    setDeleteError("");
    deleteAdminUser(email)
      .then(onDeleted)
      .catch((err) => setDeleteError(err.message))
      .finally(() => setDeleting(false));
  };

  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    fetchAdminUser(email)
      .then((res) => {
        if (!alive) return;
        const normalized = normalizeUser(res);
        setDetail({
          ...normalized,
          improvement: safeObj(res.improvement),
          tools_breakdown: safeArray(res.tools_breakdown),
          colors_breakdown: safeArray(res.colors_breakdown),
          practice_reports: safeArray(res.practice_reports),
          score_history: safeArray(res.score_history),
          sketches: safeArray(res.sketches),
          linked_child: res.linked_child || null,
          linked_parents: safeArray(res.linked_parents),
        });
      })
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [email]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const totalModes = detail?.usage?.total || 1;
  const totalColors = (detail?.colorful_count || 0) + (detail?.sketch_count || 0);
  const colorfulPct = totalColors > 0 ? Math.round((detail.colorful_count / totalColors) * 100) : 0;

  return (
    <div className="adm-drawer-backdrop" onMouseDown={onClose} role="presentation">
      <aside
        className="adm-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Customer details for ${email}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="adm-drawer-top">
          <div className="adm-drawer-nav">
            {canGoBack && (
              <button type="button" className="adm-ghost-btn" onClick={onBack}>← Back</button>
            )}
            <span className="adm-drawer-kicker">CUSTOMER 360° REPORT</span>
          </div>
          <button type="button" className="adm-close-btn" onClick={onClose} aria-label="Close customer details">✕</button>
        </div>

        {loading && <p className="adm-drawer-state">Loading full customer report…</p>}
        {error && <p className="form-error">{error}</p>}

        {!loading && !error && detail && (
          <div className="adm-drawer-body">
            {detail.role !== "admin" && (
              <div className="adm-delete-user">
                {confirming === email ? (
                  <>
                    <span>Delete {email} permanently? Scores and reports are lost.</span>
                    <button type="button" className="button adm-delete-button" disabled={deleting} onClick={removeUser}>
                      {deleting ? "Deleting…" : "Yes, delete"}
                    </button>
                    <button type="button" className="button button-ghost" disabled={deleting} onClick={() => setConfirming(null)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" className="button adm-delete-button" onClick={() => setConfirming(email)}>
                    🗑️ Delete user
                  </button>
                )}
                {deleteError && <p className="form-error">{deleteError}</p>}
              </div>
            )}
            {/* Identity Header */}
            <header className="adm-user-hero">
              <span className="adm-user-avatar" aria-hidden="true">
                {String(detail.name || "?").slice(0, 1).toUpperCase()}
              </span>
              <div className="adm-user-info">
                <h2>{detail.name}</h2>
                <p>{detail.email}</p>
                <div className="adm-pill-row">
                  <span className={`role-badge role-${detail.role}`}>{detail.role}</span>
                  <span className="level-badge">🏆 {detail.current_level}</span>
                  {detail.featured_contributor && <span className="adm-chip-gold">★ Top Contributor</span>}
                </div>
                <small className="adm-user-dates">
                  Joined {fmtDate(detail.joined)} · Last active {fmtRelative(detail.last_active)}
                </small>
              </div>
            </header>

            {/* Linked Parent / Child navigation (vice versa!) */}
            {(detail.linked_child || detail.linked_parents?.length > 0) && (
              <div className="adm-links-box">
                {detail.linked_child && (
                  <button
                    type="button"
                    className="adm-link-chip"
                    onClick={() => onSelectUser(detail.linked_child.email)}
                  >
                    👧 Linked child: <strong>{detail.linked_child.name}</strong> ({detail.linked_child.email}) →
                  </button>
                )}
                {detail.linked_parents?.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    className="adm-link-chip"
                    onClick={() => onSelectUser(p.email)}
                  >
                    👨‍👩‍👧 Linked parent: <strong>{p.name}</strong> ({p.email}) →
                  </button>
                ))}
              </div>
            )}

            {/* KPI Strip */}
            <div className="adm-drawer-kpis">
              <div className="adm-mini-kpi"><span>Avg Score</span><strong>{detail.practice_count ? `${detail.avg_score}%` : "—"}</strong></div>
              <div className="adm-mini-kpi"><span>Best Score</span><strong>{detail.practice_count ? `${detail.best_score}%` : "—"}</strong></div>
              <div className="adm-mini-kpi"><span>Match Rate</span><strong>{detail.practice_count ? `${detail.match_rate}%` : "—"}</strong></div>
              <div className="adm-mini-kpi"><span>Practice</span><strong>{detail.practice_count}</strong></div>
              <div className="adm-mini-kpi"><span>Uploads</span><strong>{detail.contributions.total}</strong></div>
              <div className="adm-mini-kpi"><span>Datasets</span><strong>{detail.contributions.datasets}</strong></div>
            </div>

            {/* Improvement Trend */}
            {detail.practice_count > 0 && (
              <div className={`trend-banner is-${detail.trend === "improving" ? "improving" : detail.trend === "needs_practice" ? "practice" : detail.trend === "first" ? "first" : "steady"}`}>
                <span className="trend-icon" aria-hidden="true">
                  {detail.trend === "improving" ? "📈" : detail.trend === "needs_practice" ? "💪" : detail.trend === "first" ? "🌟" : "⭐"}
                </span>
                <div>
                  <strong>
                    {detail.trend === "improving"
                      ? `Improving (+${detail.delta}% growth)`
                      : detail.trend === "needs_practice"
                        ? `Needs practice (${detail.delta}% vs earlier)`
                        : detail.trend === "first"
                          ? "First drawing submitted"
                          : "Steady progress"}
                  </strong>
                  <p>
                    Most drawn: <b>{detail.most_drawn_fruit ? fruitLabel(detail.most_drawn_fruit.fruit) : "—"}</b> ·
                    Favorite tool: <b>{detail.most_used_tool ? toolLabel(detail.most_used_tool.tool) : "—"}</b> ·
                    Top mode: <b>{detail.favorite_mode ? `${MODE_META[detail.favorite_mode.mode]?.emoji} ${MODE_META[detail.favorite_mode.mode]?.label}` : "—"}</b>
                  </p>
                </div>
              </div>
            )}

            {/* Mode & Tool Usage */}
            <div className="adm-drawer-grid">
              <section className="adm-subcard">
                <h3>Mode usage</h3>
                {["practice", "test", "bonus"].map((m) => (
                  <ProgressRow
                    key={m}
                    label={`${MODE_META[m].emoji} ${MODE_META[m].label}`}
                    value={detail.usage[m] || 0}
                    max={totalModes}
                    tone={m === "practice" ? "indigo" : m === "test" ? "amber" : "mint"}
                  />
                ))}
              </section>

              <section className="adm-subcard">
                <h3>Color preference</h3>
                {totalColors > 0 ? (
                  <>
                    <div className="adm-split-bar" aria-label="Colorful vs Sketch ratio">
                      <span className="is-color" style={{ width: `${colorfulPct}%` }} />
                      <span className="is-sketch" style={{ width: `${100 - colorfulPct}%` }} />
                    </div>
                    <div className="adm-split-legend">
                      <span>🌈 Colorful: <strong>{detail.colorful_count} ({colorfulPct}%)</strong></span>
                      <span>✏️ Sketch: <strong>{detail.sketch_count} ({100 - colorfulPct}%)</strong></span>
                    </div>
                  </>
                ) : (
                  <p className="adm-muted">No analyzed drawings yet.</p>
                )}
                {detail.colors_breakdown?.length > 0 && (
                  <div className="adm-swatch-row">
                    {detail.colors_breakdown.map((c) => (
                      <span key={c.color} className="adm-swatch-chip" title={`${c.color} (${c.count} strokes)`}>
                        <i style={{ background: c.color }} /> {c.pct}%
                      </span>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {detail.tools_breakdown?.length > 0 && (
              <section className="adm-subcard">
                <h3>Most used drawing tools</h3>
                <div className="adm-tools-list">
                  {detail.tools_breakdown.map((t) => (
                    <ProgressRow
                      key={t.tool}
                      label={toolLabel(t.tool)}
                      value={t.count}
                      pct={t.pct}
                      tone="violet"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Score Progression Chart */}
            {detail.score_history?.length > 0 && (
              <section className="adm-subcard">
                <h3>Score progression</h3>
                <div className="score-chart">
                  {detail.score_history.slice(-14).map((r, i) => (
                    <div key={r.id || i} className="score-bar-col">
                      <span className="score-bar-val">{r.confidence}%</span>
                      <div className="score-bar-shell">
                        <span
                          className={`score-bar-fill tier-${r.tier}`}
                          style={{ height: `${Math.max(8, r.confidence)}%` }}
                          title={`${fruitLabel(r.fruit)} · ${r.confidence}% · ${r.rating}`}
                        />
                      </div>
                      <span className="score-bar-label">{FRUIT_META[r.fruit] ? <FruitIcon id={r.fruit} alt={FRUIT_META[r.fruit].label} /> : "🎨"}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Per-fruit progress */}
            {detail.improvement?.by_fruit?.length > 0 && (
              <section className="adm-subcard">
                <h3>Progress by fruit</h3>
                <div className="fruit-progress-grid">
                  {detail.improvement.by_fruit.map((f) => (
                    <div key={f.fruit} className="fruit-progress-card">
                      <span className="fruit-progress-name">{fruitLabel(f.fruit)}</span>
                      <span className="fruit-progress-scores">
                        {f.attempts > 1 ? `${f.first_score}% → ${f.latest_score}%` : `${f.latest_score}%`} · {f.attempts}x
                      </span>
                      <span className={`delta-pill${f.delta > 0 ? " is-up" : f.delta < 0 ? " is-down" : ""}`}>
                        {f.attempts > 1
                          ? f.delta > 0 ? `▲ +${f.delta}%` : f.delta < 0 ? `▼ ${f.delta}%` : "Steady"
                          : `Best ${f.best_score}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Submitted Practice Reports */}
            <section className="adm-subcard">
              <h3>Submitted drawings &amp; AI reports ({detail.practice_reports?.length || 0})</h3>
              {detail.practice_reports?.length ? (
                <ul className="report-gallery">
                  {detail.practice_reports.map((r) => (
                    <li key={r.id} className={`report-card tier-${r.tier || "practice"}`}>
                      <div className="report-thumb">
                        {r.image_url ? (
                          <img src={r.image_url} alt={r.predicted_label || r.target_fruit} loading="lazy" />
                        ) : (
                          <span className="report-thumb-emoji">{FRUIT_META[r.predicted_fruit] ? <FruitIcon id={r.predicted_fruit} /> : "🎨"}</span>
                        )}
                      </div>
                      <div className="report-body">
                        <div className="report-head">
                          <strong>{fruitLabel(r.predicted_fruit || r.target_fruit)}</strong>
                          <span className="report-score">{r.confidence}%</span>
                        </div>
                        <div className="report-pills">
                          <span className={`prediction-rating tier-${r.tier || "practice"}`}>{r.rating}</span>
                          <span className="level-pill-sm">{r.level}</span>
                          <span className={`color-badge${r.is_colorful ? " is-colorful" : " is-sketch"}`}>
                            {r.is_colorful ? "🌈 Colorful" : "✏️ Sketch"}
                          </span>
                        </div>
                        <small className="report-target">
                          Target: {r.target_fruit || "—"} · {MODE_META[r.mode]?.label || r.mode} · {fmtRelative(r.created_at)}
                          {r.matched_target ? " · ✅ Matched" : ""}
                        </small>
                        {r.tools_used && Object.keys(r.tools_used).length > 0 && (
                          <div className="adm-mini-tags">
                            {Object.entries(r.tools_used).map(([t, cnt]) => (
                              <span key={t}>{toolLabel(t)} ×{cnt}</span>
                            ))}
                          </div>
                        )}
                        {r.message && <p className="report-message">{r.message}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="adm-muted">This user hasn&apos;t submitted any practice drawings yet.</p>
              )}
            </section>

            {/* Dataset Sketches */}
            <section className="adm-subcard">
              <h3>Contributed dataset sketches ({detail.sketches?.length || 0})</h3>
              {detail.sketches?.length ? (
                <ul className="admin-upload-grid adm-drawer-uploads">
                  {detail.sketches.map((s) => (
                    <li key={s.id} className={`admin-upload-card${s.featured ? " is-featured" : ""}`}>
                      <img src={s.image_url} alt={s.object_slug} loading="lazy" />
                      <div className="admin-upload-info">
                        <strong>{s.object_slug}</strong>
                        <span>{fmtDate(s.created_at)}</span>
                        <button
                          type="button"
                          className="admin-feature-button"
                          disabled={busyId === s.id}
                          onClick={() => {
                            onToggleFeatureImage(s.id, !s.featured);
                            setDetail((cur) => cur ? {
                              ...cur,
                              sketches: cur.sketches.map((item) => item.id === s.id ? { ...item, featured: !s.featured } : item),
                            } : cur);
                          }}
                        >
                          {s.featured ? "★ Featured" : "☆ Feature"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="adm-muted">No contributed dataset sketches yet.</p>
              )}
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Admin Dashboard Page                                          */
/* ------------------------------------------------------------------ */

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [busyName, setBusyName] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // User table filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sortBy, setSortBy] = useState("active");

  // Uploads filter
  const [uploadObjectFilter, setUploadObjectFilter] = useState("all");

  // Explore (vice versa!) state: inspect Fruit / Tool / Mode / Object -> see users
  const [exploreFocus, setExploreFocus] = useState(null); // { type, key, label, users }

  // User drilldown drawer history stack (Parent <-> Child <-> Fruit -> User)
  const [userStack, setUserStack] = useState([]);
  const selectedEmail = userStack.length ? userStack[userStack.length - 1] : null;

  const openUser = useCallback((email) => {
    if (!email) return;
    setUserStack((cur) => (cur[cur.length - 1] === email ? cur : [...cur, email]));
  }, []);

  const backUser = useCallback(() => {
    setUserStack((cur) => cur.slice(0, -1));
  }, []);

  const closeDrawer = useCallback(() => {
    setUserStack([]);
  }, []);

  const load = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError("");
    fetchAdminOverview()
      .then((res) => setData(normalizeOverview(res)))
      .catch((err) => setError(err.message))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const toggleContributor = async (name, featured) => {
    setBusyName(name);
    try {
      await featureContributor(name, featured);
      setData((current) => ({
        ...current,
        contributions: current.contributions.map((c) =>
          c.name === name ? { ...c, featured } : c,
        ),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyName(null);
    }
  };

  const toggleImage = async (id, featured) => {
    setBusyName(id);
    try {
      await featureImage(id, featured);
      setData((current) => ({
        ...current,
        uploads: current.uploads.map((u) =>
          u.id === id ? { ...u, featured } : u,
        ),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyName(null);
    }
  };

  const jumpToExplore = (type, key, label, users) => {
    setExploreFocus({ type, key, label, users: users || [] });
    setTab("explore");
  };

  const filteredUsers = useMemo(() => {
    const list = data?.users ?? [];
    const q = search.trim().toLowerCase();
    const matched = list.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (q && !(`${u.name} ${u.email}`.toLowerCase().includes(q))) return false;
      return true;
    });
    return [...matched].sort((a, b) => {
      if (sortBy === "score") return b.avg_score - a.avg_score || b.practice_count - a.practice_count;
      if (sortBy === "improved") return b.delta - a.delta || b.avg_score - a.avg_score;
      if (sortBy === "uploads") return b.contributions.total - a.contributions.total || b.practice_count - a.practice_count;
      if (sortBy === "newest") return String(b.joined || "").localeCompare(String(a.joined || ""));
      // default: most active
      const scoreA = a.practice_count + a.contributions.total;
      const scoreB = b.practice_count + b.contributions.total;
      return scoreB - scoreA || String(b.last_active || "").localeCompare(String(a.last_active || ""));
    });
  }, [data, search, roleFilter, sortBy]);

  const uploadObjects = useMemo(() => {
    const set = new Set((data?.uploads ?? []).map((u) => u.object).filter(Boolean));
    return ["all", ...Array.from(set).sort()];
  }, [data]);

  const filteredUploads = useMemo(() => {
    const list = data?.uploads ?? [];
    if (uploadObjectFilter === "all") return list;
    return list.filter((u) => u.object === uploadObjectFilter);
  }, [data, uploadObjectFilter]);

  if (error && !data) {
    return (
      <main className="page-content admin-page">
        <BackHomeLink />
        <section className="contribute-signup-gate">
          <h2>{error.includes("Admin") ? "Admin access only" : "Dashboard unavailable"}</h2>
          <p className="contribute-explain">
            {error.includes("Admin")
              ? "Sign in with an admin account to view the full customer analytics dashboard."
              : error}
          </p>
          <Link to="/login" className="button button-primary">Go to sign in</Link>
        </section>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="page-content admin-page">
        <p className="contribute-empty">Loading analytics dashboard…</p>
      </main>
    );
  }

  const { totals, analytics = {} } = data;
  const modes = analytics.modes ?? [];
  const fruits = analytics.fruits ?? [];
  const tools = analytics.tools ?? [];
  const colors = analytics.colors ?? [];
  const levels = analytics.levels ?? [];
  const objectsProgress = analytics.objects_progress ?? [];
  const scoreTimeline = analytics.score_timeline ?? [];
  const colorTotal = (analytics.color_split?.colorful || 0) + (analytics.color_split?.sketch || 0);
  const colorfulPct = colorTotal ? Math.round((analytics.color_split.colorful / colorTotal) * 100) : 0;
  const maxActivity = Math.max(1, ...((data.users ?? []).map((u) => u.practice_count + u.contributions.total)));

  return (
    <main className="page-content admin-page admin-command">
      <BackHomeLink />

      <div className="adm-header">
        <div>
          <p className="eyebrow">ADMIN COMMAND CENTER</p>
          <h1>Customer &amp; Drawing Analytics</h1>
          <p className="admin-totals">
            Track every user, score, progress bar, favorite tool &amp; most drawn fruit — click any row to inspect full details.
          </p>
        </div>
        <button
          type="button"
          className="button button-light adm-refresh-btn"
          onClick={() => load(true)}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing…" : "↻ Refresh"}
        </button>
      </div>

      {/* KPI Strip */}
      <section className="adm-kpi-grid" aria-label="Platform key metrics">
        <article className="adm-kpi-card"><span>Practice Drawings</span><strong>{totals.practice_drawings ?? 0}</strong><small>with AI reports</small></article>
        <article className="adm-kpi-card"><span>Dataset Uploads</span><strong>{totals.uploads}</strong><small>{totals.completed_datasets ?? 0} datasets done</small></article>
        <article className="adm-kpi-card"><span>Average Score</span><strong>{totals.practice_drawings ? `${totals.avg_score}%` : "—"}</strong><small>{totals.match_rate ?? 0}% target match</small></article>
        <article className="adm-kpi-card"><span>Colorful Style</span><strong>{colorTotal ? `${colorfulPct}%` : "—"}</strong><small>{totals.colorful_count ?? 0} color · {totals.sketch_count ?? 0} sketch</small></article>
      </section>

      <div className="admin-tabs adm-tabs-wrap" role="tablist" aria-label="Dashboard sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "admin-tab is-active" : "admin-tab"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {data.isLegacy && (
        <div className="trend-banner is-practice" role="status">
          <span className="trend-icon" aria-hidden="true">🔄</span>
          <div>
            <strong>Backend restart needed for full 360° tracking</strong>
            <p>Your Flask server is still running the older API version. Restart Flask (<code>start-backend.bat</code> or <code>python app.py</code>) to unlock live mode, fruit, tool, score trends, and full per-user reports.</p>
          </div>
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      {/* ---------------- OVERVIEW TAB ---------------- */}
      {tab === "overview" && (
        <div className="adm-overview-grid">
          <section className="admin-card adm-panel">
            <div className="adm-panel-head">
              <h2>Most used modes</h2>
              <small>Click to see users</small>
            </div>
            {modes.map((m) => (
              <ProgressRow
                key={m.mode}
                label={`${MODE_META[m.mode]?.emoji || "🎨"} ${m.label}`}
                sub={`${m.users?.length || 0} users`}
                value={m.count}
                pct={m.pct}
                tone={m.mode === "practice" ? "indigo" : m.mode === "test" ? "amber" : "mint"}
                onClick={() => jumpToExplore("mode", m.mode, `${MODE_META[m.mode]?.emoji} ${m.label} mode`, m.users)}
              />
            ))}
          </section>

          <section className="admin-card adm-panel">
            <div className="adm-panel-head">
              <h2>Most drawn fruits</h2>
              <small>Click to see users</small>
            </div>
            {fruits.length ? (
              fruits.map((f) => (
                <ProgressRow
                  key={f.fruit}
                  label={fruitLabel(f.fruit)}
                  sub={`Avg ${f.avg_score}% · ${f.users?.length || 0} users`}
                  value={f.count}
                  pct={f.pct}
                  tone="coral"
                  onClick={() => jumpToExplore("fruit", f.fruit, fruitLabel(f.fruit), f.users)}
                />
              ))
            ) : (
              <p className="adm-muted">No submitted practice drawings yet.</p>
            )}
          </section>

          <section className="admin-card adm-panel">
            <div className="adm-panel-head">
              <h2>Most used drawing tools</h2>
              <small>Click to see users</small>
            </div>
            {tools.length ? (
              tools.map((t) => (
                <ProgressRow
                  key={t.tool}
                  label={toolLabel(t.tool)}
                  sub={`${t.users?.length || 0} users`}
                  value={t.count}
                  pct={t.pct}
                  tone="violet"
                  onClick={() => jumpToExplore("tool", t.tool, toolLabel(t.tool), t.users)}
                />
              ))
            ) : (
              <p className="adm-muted">Tool usage will appear as users submit drawings.</p>
            )}
          </section>

          <section className="admin-card adm-panel">
            <div className="adm-panel-head">
              <h2>Color style &amp; drawing levels</h2>
              <small>All users</small>
            </div>
            {colorTotal > 0 ? (
              <>
                <div className="adm-split-bar">
                  <span className="is-color" style={{ width: `${colorfulPct}%` }} />
                  <span className="is-sketch" style={{ width: `${100 - colorfulPct}%` }} />
                </div>
                <div className="adm-split-legend">
                  <span>🌈 Colorful <strong>{colorfulPct}%</strong></span>
                  <span>✏️ Sketch <strong>{100 - colorfulPct}%</strong></span>
                </div>
              </>
            ) : (
              <p className="adm-muted">No color stats yet.</p>
            )}

            {colors.length > 0 && (
              <div className="adm-swatch-row">
                {colors.map((c) => (
                  <span key={c.color} className="adm-swatch-chip" title={`${c.color}: ${c.count} strokes`}>
                    <i style={{ background: c.color }} /> {c.pct}%
                  </span>
                ))}
              </div>
            )}

            <div className="adm-levels-wrap">
              {levels.map((l) => (
                <ProgressRow key={l.level} label={l.level} value={l.count} pct={l.pct} tone="sky" />
              ))}
            </div>
          </section>

          <section className="admin-card adm-panel adm-span-2">
            <div className="adm-panel-head">
              <h2>Dataset collection progress</h2>
              <small>5 sketches per object = 1 dataset · click any object</small>
            </div>
            <div className="adm-objects-grid">
              {objectsProgress.map((o) => (
                <ProgressRow
                  key={o.slug}
                  label={`${o.emoji} ${o.name}${o.complete ? " ✅" : ""}`}
                  sub={`${o.users?.length || 0} contributors`}
                  value={`${o.count} / ${o.goal}`}
                  pct={o.pct}
                  tone={o.complete ? "mint" : "indigo"}
                  onClick={() => jumpToExplore("object", o.slug, `${o.emoji} ${o.name}`, o.users)}
                />
              ))}
            </div>
          </section>

          {scoreTimeline.length > 0 && (
            <section className="admin-card adm-panel adm-span-2">
              <div className="adm-panel-head">
                <h2>Recent AI drawing scores</h2>
                <small>Click any bar to open that user</small>
              </div>
              <div className="score-chart adm-timeline-chart">
                {scoreTimeline.map((pt, idx) => (
                  <button
                    key={pt.id || idx}
                    type="button"
                    className="score-bar-col adm-bar-btn"
                    onClick={() => openUser(pt.user_email)}
                    title={`${pt.user_name} drew ${pt.predicted || pt.fruit}: ${pt.confidence}% (${pt.rating})`}
                  >
                    <span className="score-bar-val">{pt.confidence}%</span>
                    <div className="score-bar-shell">
                      <span className={`score-bar-fill tier-${pt.tier}`} style={{ height: `${Math.max(8, pt.confidence)}%` }} />
                    </div>
                    <span className="score-bar-label">{FRUIT_META[pt.fruit] ? <FruitIcon id={pt.fruit} alt={FRUIT_META[pt.fruit].label} /> : "🎨"}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ---------------- USERS TAB ---------------- */}
      {tab === "users" && (
        <>
          <section className="adm-kpi-grid adm-user-kpis" aria-label="User metrics">
            <article className="adm-kpi-card"><span>Total Users</span><strong>{totals.users}</strong><small>{totals.artists} artists · {totals.parents} parents</small></article>
            <article className="adm-kpi-card"><span>Active Users</span><strong>{totals.active_users ?? 0}</strong><small>drawn or uploaded</small></article>
          </section>

          <section className="admin-card adm-panel" aria-label="All registered customers">
            <div className="adm-toolbar">
              <input
                type="search"
                className="adm-search"
                placeholder="Search name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="adm-filter-pills">
                {[
                  { id: "all", label: `All (${totals.users})` },
                  { id: "user", label: `Artists (${totals.artists})` },
                  { id: "parent", label: `Parents (${totals.parents})` },
                  { id: "admin", label: `Admins (${totals.admins})` },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    className={roleFilter === pill.id ? "adm-fpill is-active" : "adm-fpill"}
                    onClick={() => setRoleFilter(pill.id)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
              <select
                className="adm-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort users"
              >
                <option value="active">Sort: Most active</option>
                <option value="score">Sort: Highest avg score</option>
                <option value="improved">Sort: Most improved</option>
                <option value="uploads">Sort: Most uploads</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Activity Progress</th>
                    <th>Score &amp; Trend</th>
                    <th>Draws Most</th>
                    <th>Uses Most</th>
                    <th>Last Active</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const totalAct = u.practice_count + u.contributions.total;
                    const actPct = Math.round((totalAct / maxActivity) * 100);
                    return (
                      <tr key={u.email} onClick={() => openUser(u.email)} className="adm-user-row">
                        <td>
                          <div className="adm-cell-user">
                            <span className="adm-avatar-sm" aria-hidden="true">{String(u.name || "?").slice(0, 1).toUpperCase()}</span>
                            <div>
                              <strong>
                                {u.name} <span className={`role-badge role-${u.role}`}>{u.role}</span>
                              </strong>
                              <small>{u.email}</small>
                              {u.child_email && <small className="adm-rel-hint">↳ Child: {u.child_email}</small>}
                              {u.parent_emails?.length > 0 && <small className="adm-rel-hint">↳ {u.parent_emails.length} linked parent{u.parent_emails.length === 1 ? "" : "s"}</small>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="adm-cell-prog">
                            <small>{u.practice_count} practice · {u.contributions.total} uploads</small>
                            <div className="adm-prog-track"><span className="adm-prog-fill tone-indigo" style={{ width: `${Math.max(totalAct ? 6 : 0, actPct)}%` }} /></div>
                          </div>
                        </td>
                        <td>
                          {u.practice_count ? (
                            <div className="adm-cell-score">
                              <strong>{u.avg_score}%</strong>
                              <span className="level-pill-sm">{u.current_level}</span>
                              {u.practice_count > 1 && (
                                <span className={`delta-pill${u.delta > 0 ? " is-up" : u.delta < 0 ? " is-down" : ""}`}>
                                  {u.delta > 0 ? `▲ +${u.delta}%` : u.delta < 0 ? `▼ ${u.delta}%` : "Steady"}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="adm-muted">No scores yet</span>
                          )}
                        </td>
                        <td>{u.most_drawn_fruit ? fruitLabel(u.most_drawn_fruit.fruit) : <span className="adm-muted">—</span>}</td>
                        <td>
                          <div className="adm-cell-tools">
                            <span>{u.most_used_tool ? toolLabel(u.most_used_tool.tool) : "—"}</span>
                            {u.favorite_mode && (
                              <small>{MODE_META[u.favorite_mode.mode]?.emoji} {MODE_META[u.favorite_mode.mode]?.label}</small>
                            )}
                          </div>
                        </td>
                        <td><small>{fmtRelative(u.last_active)}</small></td>
                        <td className="adm-cell-cta"><span>Inspect →</span></td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr><td colSpan={7} className="adm-muted" style={{ textAlign: "center", padding: 24 }}>No matching users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-card adm-panel">
            <div className="adm-panel-head">
              <h2>Recent activity feed</h2>
              <small>Click any event to inspect the customer</small>
            </div>
            <ul className="adm-activity-list">
              {(data.recent_activity ?? []).map((ev, i) => (
                <li key={`${ev.type}-${ev.user_email}-${i}`}>
                  <button
                    type="button"
                    className="adm-activity-row"
                    onClick={() => openUser(ev.user_email)}
                  >
                    <span className={`adm-ev-icon is-${ev.type}`} aria-hidden="true">
                      {ev.type === "practice" ? "🎨" : ev.type === "upload" ? "📤" : "👋"}
                    </span>
                    <span className="adm-ev-copy">
                      <strong>{ev.user_name}</strong> {ev.label}
                    </span>
                    <small>{fmtRelative(ev.timestamp)}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {/* ---------------- EXPLORE (VICE VERSA) TAB ---------------- */}
      {tab === "explore" && (
        <div className="adm-explore-grid">
          <section className="admin-card adm-panel">
            <h2>Pick any item to see its users</h2>
            <p className="adm-muted">Click a fruit, tool, mode, or object to see every user interacting with it — then click any user for their full report.</p>

            <h3 className="adm-group-title">Fruits</h3>
            <div className="adm-chip-cloud">
              {fruits.map((f) => (
                <button
                  key={f.fruit}
                  type="button"
                  className={`adm-explore-chip${exploreFocus?.type === "fruit" && exploreFocus?.key === f.fruit ? " is-active" : ""}`}
                  onClick={() => setExploreFocus({ type: "fruit", key: f.fruit, label: fruitLabel(f.fruit), users: f.users })}
                >
                  {fruitLabel(f.fruit)} <b>{f.count}</b>
                </button>
              ))}
              {!fruits.length && <span className="adm-muted">None yet</span>}
            </div>

            <h3 className="adm-group-title">Drawing Tools</h3>
            <div className="adm-chip-cloud">
              {tools.map((t) => (
                <button
                  key={t.tool}
                  type="button"
                  className={`adm-explore-chip${exploreFocus?.type === "tool" && exploreFocus?.key === t.tool ? " is-active" : ""}`}
                  onClick={() => setExploreFocus({ type: "tool", key: t.tool, label: toolLabel(t.tool), users: t.users })}
                >
                  {toolLabel(t.tool)} <b>{t.count}</b>
                </button>
              ))}
              {!tools.length && <span className="adm-muted">None yet</span>}
            </div>

            <h3 className="adm-group-title">Drawing Modes</h3>
            <div className="adm-chip-cloud">
              {modes.map((m) => (
                <button
                  key={m.mode}
                  type="button"
                  className={`adm-explore-chip${exploreFocus?.type === "mode" && exploreFocus?.key === m.mode ? " is-active" : ""}`}
                  onClick={() => setExploreFocus({ type: "mode", key: m.mode, label: `${MODE_META[m.mode]?.emoji} ${m.label} mode`, users: m.users })}
                >
                  {MODE_META[m.mode]?.emoji} {m.label} <b>{m.count}</b>
                </button>
              ))}
            </div>

            <h3 className="adm-group-title">Dataset Objects</h3>
            <div className="adm-chip-cloud">
              {objectsProgress.map((o) => (
                <button
                  key={o.slug}
                  type="button"
                  className={`adm-explore-chip${exploreFocus?.type === "object" && exploreFocus?.key === o.slug ? " is-active" : ""}`}
                  onClick={() => setExploreFocus({ type: "object", key: o.slug, label: `${o.emoji} ${o.name}`, users: o.users })}
                >
                  {o.emoji} {o.name} <b>{o.count}</b>
                </button>
              ))}
            </div>
          </section>

          <section className="admin-card adm-panel">
            <h2>{exploreFocus ? `Users for ${exploreFocus.label}` : "Select an item on the left"}</h2>
            {exploreFocus ? (
              exploreFocus.users?.length ? (
                <div className="adm-explore-users">
                  {exploreFocus.users.map((u) => {
                    const maxVal = Math.max(1, ...exploreFocus.users.map((x) => x.count));
                    return (
                      <ProgressRow
                        key={u.email || u.name}
                        label={`${u.name} (${u.email || "—"})`}
                        sub={typeof u.best_score === "number" ? `Best ${u.best_score}%` : null}
                        value={u.count}
                        max={maxVal}
                        tone="mint"
                        onClick={u.email ? () => openUser(u.email) : null}
                      />
                    );
                  })}
                </div>
              ) : (
                <p className="adm-muted">No users have used this item yet.</p>
              )
            ) : (
              <p className="adm-muted">Pick a fruit, tool, mode, or object to inspect everyone using it.</p>
            )}
          </section>
        </div>
      )}

      {/* ---------------- UPLOADS TAB ---------------- */}
      {tab === "uploads" && (
        <section className="admin-card adm-panel" aria-label="All uploaded images">
          <div className="adm-panel-head">
            <h2>Uploaded sketches ({filteredUploads.length})</h2>
            <select
              className="adm-sort"
              value={uploadObjectFilter}
              onChange={(e) => setUploadObjectFilter(e.target.value)}
              aria-label="Filter uploads by object"
            >
              {uploadObjects.map((o) => (
                <option key={o} value={o}>{o === "all" ? "All objects" : o}</option>
              ))}
            </select>
          </div>
          <ul className="admin-upload-grid">
            {filteredUploads.map((upload) => (
              <li key={upload.id} className={`admin-upload-card ${upload.featured ? "is-featured" : ""}`}>
                <img src={upload.image_url} alt={`${upload.object} by ${upload.contributor}`} loading="lazy" />
                <div className="admin-upload-info">
                  <strong>{upload.object}</strong>
                  <button
                    type="button"
                    className="adm-inline-user-btn"
                    onClick={() => openUser(upload.contributor_email)}
                  >
                    👤 {upload.contributor}
                  </button>
                  <button
                    type="button"
                    className="admin-feature-button"
                    disabled={busyName === upload.id}
                    onClick={() => toggleImage(upload.id, !upload.featured)}
                  >
                    {upload.featured ? "★ Featured" : "☆ Feature"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------------- CONTRIBUTIONS TAB ---------------- */}
      {tab === "contributions" && (
        <section className="admin-card adm-panel" aria-label="Contribution stats">
          <h2>Contribution leaderboard ({data.contributions.length})</h2>
          <ul className="admin-list">
            {data.contributions.map((entry) => {
              const maxTot = Math.max(1, ...(data.contributions.map((c) => c.total)));
              return (
                <li key={entry.name} className="admin-row adm-contrib-row">
                  <button
                    type="button"
                    className="adm-inline-user-btn admin-row-name"
                    onClick={() => entry.email && openUser(entry.email)}
                  >
                    👤 {entry.name}
                  </button>
                  <div className="adm-cell-prog">
                    <small>{entry.datasets} dataset{entry.datasets === 1 ? "" : "s"} · {entry.total} sketches</small>
                    <div className="adm-prog-track"><span className="adm-prog-fill tone-mint" style={{ width: `${Math.round((entry.total / maxTot) * 100)}%` }} /></div>
                  </div>
                  <button
                    type="button"
                    className={entry.featured ? "admin-feature-button is-on" : "admin-feature-button"}
                    disabled={busyName === entry.name}
                    onClick={() => toggleContributor(entry.name, !entry.featured)}
                  >
                    {entry.featured ? "✦ On board" : "Add to board"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {selectedEmail && (
        <UserDetailDrawer
          email={selectedEmail}
          canGoBack={userStack.length > 1}
          onBack={backUser}
          onClose={closeDrawer}
          onSelectUser={openUser}
          onToggleFeatureImage={toggleImage}
          busyId={busyName}
          onDeleted={() => { closeDrawer(); load(true); }}
        />
      )}
    </main>
  );
}
