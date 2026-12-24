import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAdminOverview,
  featureContributor,
  featureImage,
} from "../data/api";
import BackHomeLink from "../components/BackHomeLink";

const TABS = [
  { id: "users", label: "Users" },
  { id: "uploads", label: "Uploads" },
  { id: "contributions", label: "Contributions" },
];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("users");
  const [busyName, setBusyName] = useState(null);

  const load = () => {
    fetchAdminOverview()
      .then(setData)
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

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

  if (error) {
    return (
      <main className="page-content admin-page">
        <BackHomeLink />
        <section className="contribute-signup-gate">
          <h2>{error.includes("Admin") ? "Admin access only" : "Dashboard unavailable"}</h2>
          <p className="contribute-explain">
            {error.includes("Admin")
              ? "Sign in with an admin account to view the dashboard."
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
        <p className="contribute-empty">Loading dashboard…</p>
      </main>
    );
  }

  return (
    <main className="page-content admin-page">
      <BackHomeLink />
      <div className="admin-hero">
        <h1>Admin dashboard</h1>
        <p className="admin-totals">
          {data.totals.users} users · {data.totals.uploads} uploads · {data.totals.objects} objects
        </p>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Dashboard sections">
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

      {tab === "users" && (
        <section className="admin-card" aria-label="All users">
          <h2>Registered users ({data.users.length})</h2>
          <ul className="admin-list">
            {data.users.map((user) => (
              <li key={user.email} className="admin-row">
                <span className="admin-row-name">
                  {user.name}
                  {user.role === "admin" && <span className="admin-badge">admin</span>}
                </span>
                <span className="admin-row-detail">{user.email}</span>
                <span className="admin-row-detail">{user.joined ? new Date(user.joined).toLocaleDateString() : "—"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "uploads" && (
        <section className="admin-card" aria-label="All uploaded images">
          <h2>Uploaded sketches ({data.uploads.length})</h2>
          <ul className="admin-upload-grid">
            {data.uploads.map((upload) => (
              <li key={upload.id} className={`admin-upload-card ${upload.featured ? "is-featured" : ""}`}>
                <img src={upload.image_url} alt={`${upload.object} by ${upload.contributor}`} loading="lazy" />
                <div className="admin-upload-info">
                  <strong>{upload.object}</strong>
                  <span>{upload.contributor}</span>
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

      {tab === "contributions" && (
        <section className="admin-card" aria-label="Contribution stats">
          <h2>Contribution stats ({data.contributions.length})</h2>
          <ul className="admin-list">
            {data.contributions.map((entry) => (
              <li key={entry.name} className="admin-row">
                <span className="admin-row-name">{entry.name}</span>
                <span className="admin-row-detail">
                  {entry.datasets} dataset{entry.datasets === 1 ? "" : "s"} · {entry.total} sketches
                </span>
                <button
                  type="button"
                  className={entry.featured ? "admin-feature-button is-on" : "admin-feature-button"}
                  disabled={busyName === entry.name}
                  onClick={() => toggleContributor(entry.name, !entry.featured)}
                >
                  {entry.featured ? "✦ On board" : "Add to board"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
