import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchObjects,
  fetchContributors,
  createObject,
  submitDrawing,
  IMAGES_PER_DATASET,
  DATASETS_FOR_TOP_CONTRIBUTOR,
  getMe,
  API_BASE,
} from "../data/api";
import { DrawingCanvas } from "../components/ContributeCanvas";
import { objectEmoji } from "../components/ObjectArt";
import { getSignedInUser, clearSignedInUser } from "../data/contributions";

function TopContributors({ contributors }) {
  const featured = contributors.filter((c) => c.featured);
  const board = featured.length > 0 ? featured : contributors;
  return (
    <section className="top-contributors" aria-labelledby="top-contributors-heading">
      <p className="eyebrow">COMMUNITY</p>
      <h2 id="top-contributors-heading">Top Contributors</h2>
      <p className="contribute-explain">
        Ranked by datasets — {IMAGES_PER_DATASET} sketches each{featured.length > 0 ? " · ✨ hand-picked by our team" : ""}.
      </p>
      {board.length === 0 ? (
        <p className="contribute-empty">No top contributors yet — be the first!</p>
      ) : (
        <ol className="contributors-list">
          {board.map((entry, index) => (
            <li key={entry.name} className="contributor-row">
              <span className="contributor-rank">{["🥇", "🥈", "🥉"][index] || index + 1}</span>
              <span className="contributor-name">{entry.featured ? "✦ " : ""}{entry.name}</span>
              <span className="contributor-stat">
                {entry.datasets} dataset{entry.datasets === 1 ? "" : "s"} · {entry.total} sketches
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AuthGate() {
  return (
    <section className="contribute-auth-gate" aria-labelledby="gate-heading">
      <div className="gate-icon" aria-hidden="true">✏️</div>
      <h2 id="gate-heading">Sign in to contribute</h2>
      <p className="contribute-explain">
        Sketches are credited to your account. Create one in seconds — it keeps your work and your dataset count safe.
      </p>
      <div className="contribute-auth-actions">
        <Link to="/signup" className="button button-primary">Create account</Link>
        <Link to="/login" className="button button-secondary">Sign in</Link>
      </div>
    </section>
  );
}

function ObjectPicker({ objects, onPick, onAddObject, signedIn }) {
  const [newName, setNewName] = useState("");
  const [refFile, setRefFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAdd = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onAddObject(newName.trim(), refFile);
      setNewName("");
      setRefFile(null);
      event.currentTarget.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="contribute-draw" aria-labelledby="pick-object-heading">
      <p className="eyebrow">PICK AN OBJECT</p>
      <h2 id="pick-object-heading">Choose what to sketch</h2>
      <p className="contribute-explain">{IMAGES_PER_DATASET} sketches of one object = 1 dataset.</p>
      <ul className="contribute-fruit-grid">
        {objects.map((object) => {
          const complete = object.image_count >= IMAGES_PER_DATASET;
          return (
            <li key={object.slug} className={`contribute-fruit-card${complete ? " is-complete" : ""}`}>
              <div className="contribute-fruit-art" aria-hidden="true">
                {object.reference_url ? (
                  <img src={object.reference_url} alt="" loading="lazy" />
                ) : (
                  <span className="object-emoji">{objectEmoji(object.slug, object.emoji)}</span>
                )}
              </div>
              <div className="contribute-fruit-info">
                <strong>{objectEmoji(object.slug, object.emoji)} {object.name}</strong>
                <span className="contribute-count">
                  {complete ? "✅ Dataset complete!" : `🎨 ${object.image_count} / ${IMAGES_PER_DATASET} sketches`}
                </span>
                <div className="contribute-bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (object.image_count / IMAGES_PER_DATASET) * 100)}%` }} />
                </div>
              </div>
              <button type="button" className="submit-button contribute-draw-button" onClick={() => onPick(object)}>
                {complete ? "Keep sketching ✏️" : "Sketch it ✏️"}
              </button>
            </li>
          );
        })}
      </ul>

      <form className="add-object-box" onSubmit={handleAdd}>
        <p className="add-object-title">➕ Add your own object</p>
        <p className="add-object-sub">Can’t find what you want to draw? Type it here and it becomes a brand-new sketch target for everyone!</p>
        <div className="add-object-row">
          <label className="form-field">
            <span>Object name</span>
            <input
              type="text"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="e.g. Kite, Robot, Pizza…"
              maxLength={30}
              required
            />
          </label>
          <label className="form-field">
            <span>Reference photo (optional)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => setRefFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Adding…" : "Add object"}
          </button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </section>
  );
}

function NewObjectBox({ object, onBack, onDone }) {
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(0);
  const canvasRef = useRef(null);
  const emoji = objectEmoji(object.slug, object.emoji);

  const save = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setStatus("saving");
    setMessage("");
    try {
      const blob = await canvas.toBlob("image/png");
      const result = await submitDrawing({ object: object.slug, blob });
      setCount(result.object_count);
      setStatus("done");
      setMessage(`Saved! ${result.object_count} / ${IMAGES_PER_DATASET} for ${object.name}.`);
      canvasRef.current?.clearCanvas();
    } catch (err) {
      setStatus("error");
      setMessage(err.message);
    }
  };

  return (
    <section className="new-object-box" aria-labelledby="new-object-heading">
      <div className="new-object-head">
        <span className="new-object-badge">✨ New object added</span>
        <h2 id="new-object-heading">{emoji} {object.name}</h2>
        <p className="contribute-explain">
          Your object is live for everyone! Make the first sketch for it right here.
        </p>
      </div>
      <div className={`sketch-reference ${object.reference_url ? "has-photo" : ""}`}>
        <span className="sketch-reference-label">Reference</span>
        <div className="sketch-reference-art" aria-hidden="true">
          {object.reference_url ? <img src={object.reference_url} alt="" /> : <span className="object-emoji sketch-emoji">{emoji}</span>}
        </div>
      </div>
      <DrawingCanvas ref={canvasRef} label={`${object.name} sketch canvas`} />
      <div className="sketch-panel-actions">
        <button type="button" className="submit-button" onClick={save} disabled={status === "saving"}>
          {status === "saving" ? "Uploading…" : "Contribute first sketch"}
        </button>
        <button type="button" className="button button-light" onClick={onBack}>Back to objects</button>
        {message && (
          <p className={status === "error" ? "form-error" : "submit-confirmation"} role="status">{message}</p>
        )}
        {count >= IMAGES_PER_DATASET && (
          <button type="button" className="button button-primary" onClick={onDone}>Done ✓</button>
        )}
      </div>
    </section>
  );
}

function SketchPanel({ object, onBack }) {
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(object.image_count);
  const [total, setTotal] = useState(null);
  const canvasRef = useRef(null);
  const canvasAnchorRef = useRef(null);
  const emoji = objectEmoji(object.slug, object.emoji);

  // Land the user straight on the canvas when the panel opens.
  useEffect(() => {
    canvasAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const saveDrawing = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setStatus("saving");
    setMessage("");
    try {
      const blob = await canvas.toBlob("image/png");
      const result = await submitDrawing({ object: object.slug, blob });
      setCount(result.object_count);
      setTotal(result.contributor_total);
      setStatus("done");
      setMessage(`Saved! ${result.object_count} / ${IMAGES_PER_DATASET} for ${object.name}.`);
      canvasRef.current?.clearCanvas();
    } catch (err) {
      setStatus("error");
      setMessage(err.message);
    } finally {
      setStatus((current) => (current === "saving" ? "idle" : current));
    }
  };

  return (
    <section className="contribute-sketch-panel" aria-label={`Sketch ${object.name}`}>
      <div className="sketch-panel-head">
        <button type="button" className="text-button" onClick={onBack}>← All objects</button>
        <h2>{emoji} Sketch: {object.name}</h2>
        <span className="contribute-count">{count} / {IMAGES_PER_DATASET} to a dataset</span>
      </div>
      <div ref={canvasAnchorRef} className="canvas-anchor" aria-hidden="true" />
      <div className={`sketch-reference ${object.reference_url ? "has-photo" : ""}`}>
        <span className="sketch-reference-label">Reference</span>
        <div className="sketch-reference-art" aria-hidden="true">
          {object.reference_url ? <img src={object.reference_url} alt="" /> : <span className="object-emoji sketch-emoji">{emoji}</span>}
        </div>
      </div>
      <DrawingCanvas ref={canvasRef} label={`${object.name} sketch canvas`} />
      <div className="sketch-panel-actions">
        <button type="button" className="submit-button" onClick={saveDrawing} disabled={status === "saving"}>
          {status === "saving" ? "Uploading…" : "Contribute sketch"}
        </button>
        {message && (
          <p className={status === "error" ? "form-error" : "submit-confirmation"} role="status">{message}</p>
        )}
        <p className="sketch-progress-line">🎨 Sketch {IMAGES_PER_DATASET} drawings to complete 1 dataset for {object.name}.</p>
        {total !== null && <p className="contribute-count">🏆 You've contributed {total} sketches in total!</p>}
      </div>
    </section>
  );
}

export default function ContributePage({ isSignedIn = false }) {
  const [me, setMe] = useState(null);
  const [checked, setChecked] = useState(false);
  const [objects, setObjects] = useState(null);
  const [contributors, setContributors] = useState([]);
  const [selected, setSelected] = useState(null);
  const [newObject, setNewObject] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let alive = true;
    getMe()
      .then((user) => alive && setMe(user))
      .catch(() => alive && setMe({ signedIn: false }))
      .finally(() => alive && setChecked(true));
    fetchObjects()
      .then((data) => alive && setObjects(data))
      .catch((err) => alive && setLoadError(err.message));
    fetchContributors()
      .then((data) => alive && setContributors(data))
      .catch(() => { });
    return () => { alive = false; };
  }, []);

  const handleAddObject = async (name, referenceFile) => {
    const created = await createObject(name, referenceFile);
    const withCount = { ...created, image_count: 0 };
    setObjects((current) =>
      [...current, withCount].sort((a, b) => a.name.localeCompare(b.name)),
    );
    // Open the dedicated "new object" sketch box so the user can draw it now.
    setSelected(null);
    setNewObject(withCount);
  };

  const refreshObjects = () => {
    fetchObjects().then(setObjects).catch(() => { });
  };

  const signedIn = isSignedIn && checked && me?.signedIn;

  return (
    <main className="page-content contribute-page">
      <div className="contribute-hero">
        <Link to="/" className="back-home-link">← Back to Home</Link>
        <h1>Contribute sketches</h1>
        <p>Draw once, train the dataset. {IMAGES_PER_DATASET} sketches of an object = 1 dataset.</p>
      </div>

      {!checked ? null : signedIn ? (
        <p className="welcome-chip">👋 Hi {me.name} — pick an object below and start sketching!</p>
      ) : (
        <AuthGate />
      )}

      {loadError ? (
        <section className="contribute-signup-gate" role="alert">
          <h2>Backend not connected</h2>
          <p className="contribute-explain">
            Could not reach the FruitSketch API at <code>{API_BASE}</code> ({loadError}).
          </p>
          {/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(API_BASE) ? (
            <>
              <ol className="offline-steps">
                <li>Open a terminal in <code>image_upload_project</code>.</li>
                <li>
                  Start the backend: <code>.\venv\Scripts\python.exe app.py</code>
                </li>
                <li>Reload this page once it prints <code>Running on http://127.0.0.1:5000</code>.</li>
              </ol>
              <p className="contribute-explain">
                Tip: run <code>start-dev.ps1</code> from the project root to start the backend and
                frontend together.
              </p>
            </>
          ) : (
            <p className="contribute-explain">
              This site is deployed — the API runs on a free host that sleeps when idle. Wait
              about 30 seconds for it to wake up, then reload this page. If it still fails, check
              that the backend is running and that the <code>/api</code> proxy in{" "}
              <code>vercel.json</code> points at it.
            </p>
          )}
        </section>
      ) : null}

      {signedIn && newObject ? (
        <NewObjectBox
          object={newObject}
          onBack={() => { setNewObject(null); refreshObjects(); }}
          onDone={() => { setNewObject(null); refreshObjects(); }}
        />
      ) : null}

      {signedIn && selected ? (
        <SketchPanel object={selected} onBack={() => { setSelected(null); refreshObjects(); }} />
      ) : null}

      {signedIn && objects ? (
        <ObjectPicker objects={objects} onPick={setSelected} onAddObject={handleAddObject} />
      ) : null}

      <TopContributors contributors={contributors} />
    </main>
  );
}
