import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchObjects,
  createObject,
  submitDrawing,
  IMAGES_PER_DATASET,
  getMe,
  API_BASE,
} from "../data/api";
import { DrawingCanvas } from "../components/ContributeCanvas";
import { ObjectArt, objectEmoji, objectImage } from "../components/ObjectArt";

/* ------------------------------------------------------------------ */
/*  Sign-in gate                                                       */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Object picker (grid)                                               */
/* ------------------------------------------------------------------ */

function ObjectPicker({ objects, onPick, onAddObject }) {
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
      <p className="eyebrow">STEP 1 · PICK AN OBJECT</p>
      <h2 id="pick-object-heading">Choose what to sketch</h2>
      <p className="contribute-explain">{IMAGES_PER_DATASET} sketches of one object = 1 dataset.</p>

      <ul className="contribute-fruit-grid">
        {objects.map((object) => {
          const complete = object.image_count >= IMAGES_PER_DATASET;
          return (
            <li key={object.slug} className={`contribute-fruit-card${complete ? " is-complete" : ""}`}>
              <div className={`contribute-fruit-art${objectImage(object.slug) ? " has-art" : ""}`} aria-hidden="true">
                <ObjectArt slug={object.slug} referenceUrl={object.reference_url} emoji={object.emoji} />
              </div>
              <div className="contribute-fruit-info">
                <strong>
                  {objectImage(object.slug) ? null : `${objectEmoji(object.slug, object.emoji)} `}
                  {object.name}
                </strong>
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

/* ------------------------------------------------------------------ */
/*  Studio: canvas on the left, reference + actions on the right       */
/* ------------------------------------------------------------------ */

function SketchStudio({ object, onBack, onDone, isNew = false }) {
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(isNew ? 0 : object.image_count);
  const [total, setTotal] = useState(null);
  const canvasRef = useRef(null);
  const canvasAnchorRef = useRef(null);
  const emoji = objectEmoji(object.slug, object.emoji);
  const complete = count >= IMAGES_PER_DATASET;

  // Land the user straight on the canvas when the studio opens.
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
      if (typeof result.contributor_total === "number") setTotal(result.contributor_total);
      setStatus("done");
      setMessage(`Saved! ${result.object_count} / ${IMAGES_PER_DATASET} sketches for ${object.name}.`);
      canvasRef.current?.clearCanvas();
    } catch (err) {
      setStatus("error");
      setMessage(err.message);
    } finally {
      setStatus((current) => (current === "saving" ? "idle" : current));
    }
  };

  return (
    <section className="contribute-studio" aria-label={`Sketch ${object.name}`}>
      <div ref={canvasAnchorRef} className="canvas-anchor" aria-hidden="true" />

      <div className="studio-head">
        <div className="studio-head-left">
          <button type="button" className="text-button studio-back" onClick={onBack}>← All objects</button>
          <h2>{emoji} {isNew ? "New object: " : "Sketch: "}{object.name}</h2>
          {isNew && <p className="contribute-explain studio-sub">Your object is live for everyone — make the first sketch!</p>}
        </div>
        <div className="studio-progress">
          <span className="contribute-count">{complete ? "✅ Dataset complete!" : `🎨 ${count} / ${IMAGES_PER_DATASET} sketches`}</span>
          <div className="contribute-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (count / IMAGES_PER_DATASET) * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Canvas on the left, drawing tools on the right */}
      <div className="studio-body">
        <DrawingCanvas ref={canvasRef} label={`${object.name} sketch canvas`} />
      </div>

      <div className="sketch-panel-actions">
        <button type="button" className="submit-button" onClick={saveDrawing} disabled={status === "saving"}>
          {status === "saving" ? "Uploading…" : "Contribute sketch"}
        </button>
        {complete && (
          <button type="button" className="button button-primary" onClick={onDone}>Done ✓</button>
        )}
        {message && (
          <p className={status === "error" ? "form-error" : "submit-confirmation"} role="status">{message}</p>
        )}
        {total !== null && <p className="contribute-count">🏆 You've contributed {total} sketches in total!</p>}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function ContributePage({ isSignedIn = false, initialObject = null }) {
  const [me, setMe] = useState(null);
  const [checked, setChecked] = useState(false);
  const [objects, setObjects] = useState(null);
  const [selected, setSelected] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [autoOpened, setAutoOpened] = useState(false);

  useEffect(() => {
    let alive = true;
    getMe()
      .then((user) => alive && setMe(user))
      .catch(() => alive && setMe({ signedIn: false }))
      .finally(() => alive && setChecked(true));
    fetchObjects()
      .then((data) => alive && setObjects(data))
      .catch((err) => alive && setLoadError(err.message));
    return () => { alive = false; };
  }, []);

  // Coming from "New Design" with a starter object -> open its studio directly.
  const signedIn = isSignedIn && checked && me?.signedIn;

  // Open the studio for the requested object (e.g. /contribute?object=apple).
  // Objects may not exist yet in the database (fruits, flowers, ...), in which
  // case we show the picker so the user can add it with one click.
  useEffect(() => {
    if (!signedIn || !objects || autoOpened || !initialObject) return;
    const match = objects.find((item) => item.slug === initialObject);
    if (match) {
      setSelected(match);
      setIsNew(false);
    }
    setAutoOpened(true);
  }, [signedIn, objects, autoOpened, initialObject]);

  const handleAddObject = async (name, referenceFile) => {
    const created = await createObject(name, referenceFile);
    const withCount = { ...created, image_count: 0 };
    setObjects((current) =>
      [...current, withCount].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setSelected(withCount);
    setIsNew(true);
  };

  const refreshObjects = () => {
    fetchObjects()
      .then((data) => {
        setObjects(data);
        // Keep the studio in sync with the latest counts if it is still open.
        setSelected((current) =>
          current ? data.find((item) => item.slug === current.slug) ?? current : current,
        );
      })
      .catch(() => { });
  };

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

      {signedIn && selected ? (
        <SketchStudio
          key={selected.slug}
          object={selected}
          isNew={isNew}
          onBack={() => { setSelected(null); setIsNew(false); refreshObjects(); }}
          onDone={() => { setSelected(null); setIsNew(false); refreshObjects(); }}
        />
      ) : null}

      {signedIn && objects && !selected ? (
        <ObjectPicker objects={objects} onPick={(obj) => { setSelected(obj); setIsNew(false); }} onAddObject={handleAddObject} />
      ) : null}
    </main>
  );
}
