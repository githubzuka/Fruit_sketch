import { fruitIconUrl } from "../components/FruitIcon";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchObjects,
  fetchObjectPreview,
  createObject,
  submitDrawing,
  IMAGES_PER_DATASET,
  getMe,
  API_BASE,
} from "../data/api";
import { DrawingCanvas } from "../components/ContributeCanvas";
import { ObjectArt, objectEmoji } from "../components/ObjectArt";
import { REFERENCE_PHOTOS, REFERENCE_SLUGS, referencePhotoFor } from "../data/referencePhotos";
import BackHomeLink from "../components/BackHomeLink";

/* ------------------------------------------------------------------ */
/*  Sign-in gate (login required before contributing)                  */
/* ------------------------------------------------------------------ */

function AuthGate() {
  return (
    <section className="contribute-auth-gate" aria-labelledby="gate-heading">
      <div className="gate-icon" aria-hidden="true">🔒</div>
      <h2 id="gate-heading">Sign in to contribute</h2>
      <p className="contribute-explain">
        Please log in or create a free account before contributing sketches to the dataset.
        Want to try drawing first? You can draw up to 3 items free in Training, Test, or Surprise mode.
      </p>
      <div className="contribute-auth-actions">
        <Link to="/login" className="button button-primary">Sign in</Link>
        <Link to="/signup" className="button button-secondary">Create account</Link>
        <Link to="/" className="button button-light">Try 3 free drawings →</Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Object picker: the 5 extracted references + add your own object    */
/* ------------------------------------------------------------------ */

function ObjectPicker({ objects, onPick, onAddObject }) {
  const [newName, setNewName] = useState("");
  const [refFile, setRefFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Real photo preview for the typed object (extracted via the backend).
  const lookupPreview = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setError("Please enter an object name.");
      return;
    }
    setError("");
    setPreviewError("");
    setPreviewBusy(true);
    try {
      const data = await fetchObjectPreview(trimmed);
      setPreview(data.image_url);
    } catch (err) {
      setPreview(null);
      setPreviewError(err.message);
    } finally {
      setPreviewBusy(false);
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError("Please enter an object name.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onAddObject(trimmed, refFile);
      setNewName("");
      setRefFile(null);
      setPreview(null);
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
      <p className="contribute-explain">
        Pick one of the 5 extracted reference images below, or add your own object to sketch.
        {" "}{IMAGES_PER_DATASET} sketches of one object = 1 dataset.
      </p>

      <ul className="contribute-fruit-grid contribute-ref-grid">
        {objects.map((object) => {
          const complete = object.image_count >= IMAGES_PER_DATASET;
          const refPhoto = referencePhotoFor(object.slug);
          return (
            <li key={object.slug} className={`contribute-fruit-card${complete ? " is-complete" : ""}`}>
              <div className={`contribute-fruit-art${refPhoto ? " is-ref-photo" : ""}`}>
                <ObjectArt slug={object.slug} referenceUrl={object.reference_url} emoji={object.emoji} />
              </div>
              <div className="contribute-fruit-info">
                <strong>
                  {refPhoto || fruitIconUrl(object.slug) ? null : `${objectEmoji(object.slug, object.emoji)} `}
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
        <p className="add-object-title">➕ Select or add your own object</p>
        <p className="add-object-sub">
          Want to draw something else? Type any object name — we&apos;ll automatically extract a real image for it
          (and add it to contributions), or upload your own photo.
        </p>
        <div className="add-object-row">
          <label className="form-field">
            <span>Object name</span>
            <input
              type="text"
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value);
                setPreview(null);
                setPreviewError("");
              }}
              placeholder="e.g. Kite, Robot, Pizza…"
              maxLength={30}
              required
            />
          </label>
          <label className="form-field">
            <span>Reference photo (optional — we extract one automatically)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => setRefFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Extracting…" : "Add & sketch ✏️"}
          </button>
        </div>
        <div className="object-preview-row">
          <button type="button" className="button button-light" onClick={lookupPreview} disabled={previewBusy || !newName.trim()}>
            {previewBusy ? "Finding image…" : "🔍 Preview real image"}
          </button>
          {preview && (
            <figure className="object-preview-card">
              <img src={preview} alt={`${newName} preview`} loading="lazy" decoding="async" />
              <figcaption>Real image found for “{newName.trim()}”</figcaption>
            </figure>
          )}
          {previewError && <span className="form-error">{previewError}</span>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Studio: proper canvas + reference photo + full drawing tools       */
/* ------------------------------------------------------------------ */

function SketchStudio({ object, onBack, onDone, isNew = false }) {
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(isNew ? 0 : object.image_count);
  const [total, setTotal] = useState(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const canvasRef = useRef(null);
  const canvasAnchorRef = useRef(null);
  const emoji = objectEmoji(object.slug, object.emoji);
  const complete = count >= IMAGES_PER_DATASET;
  const refPhoto = referencePhotoFor(object.slug);
  const refSrc = fruitIconUrl(object.slug) ?? refPhoto?.src ?? object.reference_url ?? null;

  useEffect(() => {
    canvasAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const saveDrawing = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!strokeCount) {
      setStatus("error");
      setMessage("Draw something on the canvas before contributing.");
      return;
    }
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
          <h2>{fruitIconUrl(object.slug) ? "" : emoji} {isNew ? "New object: " : "Sketch: "}{object.name}</h2>
          <p className="contribute-explain studio-sub">
            {isNew
              ? "Your object is ready — make the first sketch!"
              : "Use the tools to sketch beside the reference image. Toggle trace guide anytime."}
          </p>
        </div>
        <div className="studio-progress">
          <span className="contribute-count">{complete ? "✅ Dataset complete!" : `🎨 ${count} / ${IMAGES_PER_DATASET} sketches`}</span>
          <div className="contribute-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (count / IMAGES_PER_DATASET) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="studio-body">
        <DrawingCanvas
          ref={canvasRef}
          label={`${object.name} sketch canvas`}
          referenceSrc={refSrc}
          referenceName={object.name}
          onStrokeCountChange={setStrokeCount}
          sidebarTop={
            refSrc ? (
              <figure className="studio-reference-card">
                <img
                  src={refSrc}
                  alt={`${object.name} reference`}
                  width="220"
                  height="220"
                  decoding="async"
                />
                <figcaption>{object.name} reference</figcaption>
              </figure>
            ) : (
              <div className="studio-reference-card is-placeholder">
                <span className="studio-ref-emoji" aria-hidden="true">{emoji}</span>
                <span>{object.name}</span>
              </div>
            )
          }
          sidebarBottom={
            <div className="studio-contribute-actions">
              <button
                type="button"
                className="submit-button"
                onClick={saveDrawing}
                disabled={status === "saving"}
              >
                {status === "saving" ? "Uploading…" : "Contribute sketch"}
              </button>
              {complete && (
                <button type="button" className="button button-primary" onClick={onDone}>
                  Done ✓
                </button>
              )}
              {message && (
                <p className={status === "error" ? "form-error" : "submit-confirmation"} role="status">
                  {message}
                </p>
              )}
              {total !== null && (
                <p className="contribute-count">🏆 You&apos;ve contributed {total} sketches in total!</p>
              )}
            </div>
          }
        />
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
  const [dbObjects, setDbObjects] = useState(null);
  const [customObjects, setCustomObjects] = useState([]);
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
      .then((data) => alive && setDbObjects(data))
      .catch((err) => alive && setLoadError(err.message));
    return () => { alive = false; };
  }, []);

  const signedIn = isSignedIn && checked && Boolean(me?.signedIn);

  // Show only the 5 extracted reference images (+ any object the user adds themselves).
  const displayObjects = useMemo(() => {
    const bySlug = new Map((dbObjects ?? []).map((item) => [item.slug, item]));
    const refs = REFERENCE_PHOTOS.map((ref) => {
      const existing = bySlug.get(ref.slug);
      return {
        slug: ref.slug,
        name: ref.name,
        emoji: ref.emoji,
        image_count: existing?.image_count ?? 0,
        reference_url: ref.src,
      };
    });
    const extras = customObjects
      .filter((item) => !REFERENCE_SLUGS.has(item.slug))
      .map((item) => ({
        ...item,
        image_count: bySlug.get(item.slug)?.image_count ?? item.image_count ?? 0,
      }));
    return [...refs, ...extras];
  }, [dbObjects, customObjects]);

  // Open the studio directly when navigated with state.object (e.g. from /design).
  useEffect(() => {
    if (!signedIn || autoOpened || !initialObject) return;
    const match = displayObjects.find((item) => item.slug === initialObject);
    if (match) {
      setSelected(match);
      setIsNew(false);
    }
    setAutoOpened(true);
  }, [signedIn, autoOpened, initialObject, displayObjects]);

  const handleAddObject = async (name, referenceFile) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
    const refMatch = displayObjects.find((item) => item.slug === slug);
    if (refMatch) {
      setSelected(refMatch);
      setIsNew(false);
      return;
    }

    const existingDb = (dbObjects ?? []).find((item) => item.slug === slug);
    if (existingDb) {
      const custom = { ...existingDb, image_count: existingDb.image_count ?? 0 };
      setCustomObjects((current) =>
        current.some((item) => item.slug === custom.slug) ? current : [...current, custom],
      );
      setSelected(custom);
      setIsNew(false);
      return;
    }

    const created = await createObject(name, referenceFile);
    const withCount = { ...created, image_count: 0 };
    setDbObjects((current) => [...(current ?? []), withCount]);
    setCustomObjects((current) => [...current, withCount]);
    setSelected(withCount);
    setIsNew(true);
  };

  const refreshObjects = () => {
    fetchObjects()
      .then((data) => {
        setDbObjects(data);
        setSelected((current) => {
          if (!current) return null;
          const updated = data.find((item) => item.slug === current.slug);
          return updated ? { ...current, image_count: updated.image_count ?? 0 } : current;
        });
      })
      .catch(() => { });
  };

  return (
    <main className="page-content contribute-page">
      <div className="contribute-hero">
        <BackHomeLink />
        <h1>Contribute sketches</h1>
        <p>Draw once, train the dataset. {IMAGES_PER_DATASET} sketches of an object = 1 dataset.</p>
      </div>

      {!checked ? (
        <p className="contribute-empty">Checking your account…</p>
      ) : !signedIn ? (
        <AuthGate />
      ) : (
        <>
          <p className="welcome-chip">👋 Hi {me.name} — pick one of the 5 reference images or add your own object!</p>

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

          {selected ? (
            <SketchStudio
              key={selected.slug}
              object={selected}
              isNew={isNew}
              onBack={() => { setSelected(null); setIsNew(false); refreshObjects(); }}
              onDone={() => { setSelected(null); setIsNew(false); refreshObjects(); }}
            />
          ) : (
            <ObjectPicker
              objects={displayObjects}
              onPick={(obj) => { setSelected(obj); setIsNew(false); }}
              onAddObject={handleAddObject}
            />
          )}
        </>
      )}
    </main>
  );
}
