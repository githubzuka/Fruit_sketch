import FruitIcon from "../components/FruitIcon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import DrawingCanvas from "../components/DrawingCanvas";
import FruitPicker from "../components/FruitPicker";
import ModePicker from "../components/ModePicker";
import DrawingReport from "../components/DrawingReport";
import { DRAWING_MODES, FRUITS } from "../data/fruits";
import { fetchDrawingUsage, recordDrawingUsage } from "../data/api";
import { GUEST_DRAW_LIMIT, getGuestDraws, addGuestDraw, savePendingDrawing, getPendingDrawing, clearPendingDrawing } from "../data/guestTrial";
import { predictFruitFromElement, buildCoachingTips } from "../ml/fruitPredictor";

function randomFruit() {
  return FRUITS[Math.floor(Math.random() * FRUITS.length)];
}

const CONFETTI = ["apple", "banana", "grapes", "strawberry", "⭐", "✨", "watermelon", "pear"];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, (_, id) => ({
        id,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 1.5 + Math.random() * 1.3,
        size: 16 + Math.random() * 16,
        drift: (Math.random() - 0.5) * 180,
        emoji: CONFETTI[id % CONFETTI.length],
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          style={{ left: `${p.left}%`, fontSize: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s`, "--drift": `${p.drift}px` }}
        >
          {p.emoji.length > 2 ? <FruitIcon id={p.emoji} /> : p.emoji}
        </span>
      ))}
    </div>
  );
}

function CanvasPlaceholder({ message }) {
  return (
    <div className="canvas-placeholder" aria-label="Drawing canvas">
      <div>
        <span className="placeholder-pencil" aria-hidden="true">🎨</span>
        <p>{message}</p>
        <small className="placeholder-sub">
          Learn to draw fruits step by step — then hit Submit to see your drawing level &amp; feedback!
        </small>
      </div>
    </div>
  );
}

export default function DrawingPage({ mode, onSelectMode, isSignedIn, onRequireAuth }) {
  const { state } = useLocation();
  const canvasRef = useRef(null);
  const initialFruit = mode === "bonus"
    ? randomFruit()
    : FRUITS.find((fruit) => fruit.name === state?.fruit) ?? null;
  const [selectedFruit, setSelectedFruit] = useState(initialFruit);
  // Local copy of the mode so a replayed guest drawing still knows which mode
  // it belongs to even when App's mode was reset by the sign-up redirect.
  const [activeMode, setActiveMode] = useState(mode);
  useEffect(() => {
    if (mode) setActiveMode(mode);
  }, [mode]);
  const effectiveCurrentMode = mode ?? activeMode;
  const [step, setStep] = useState(() => {
    if (!mode) return "mode";
    return mode === "bonus" || initialFruit ? "ready" : "fruit";
  });
  const [strokeCount, setStrokeCount] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [guestPromptOpen, setGuestPromptOpen] = useState(false);
  // Whether the single fruit/step already posted is the one currently on the
  // canvas — when true, the centered result stays visible until the user
  // starts a new drawing (otherwise a busy finishing pointer-up would kick
  // them straight back to the canvas).
  const presentedRef = useRef(false);
  const [usage, setUsage] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [drawingImage, setDrawingImage] = useState(null);
  const [coachingTips, setCoachingTips] = useState([]);
  const [improvementDelta, setImprovementDelta] = useState(null);
  const [guestDraws, setGuestDraws] = useState(getGuestDraws);
  const guestRemaining = Math.max(0, GUEST_DRAW_LIMIT - guestDraws);
  const guestLimitReached = !isSignedIn && guestRemaining <= 0;
  // A drawing stashed by a guest right before signing up is replayed here once.
  const pendingRef = useRef(null);
  const [restoredStrokes, setRestoredStrokes] = useState(null);
  const [restoringPending, setRestoringPending] = useState(() => {
    const p = getPendingDrawing();
    return Boolean(isSignedIn && p && p.strokes?.length);
  });

  // After sign up / sign in: track the guest's last drawing automatically, with
  // feedback on how to make it even better (more colours, bolder outline, ...).
  useEffect(() => {
    if (!isSignedIn) return;
    const pending = getPendingDrawing();
    if (!pending || !pending.strokes?.length) return;
    clearPendingDrawing();
    const fruit = FRUITS.find((f) => f.id === pending.fruitId) ?? null;
    if (!fruit) { setRestoringPending(false); return; }
    pendingRef.current = pending;
    // Guest draws only count one of the 3 free tries, so store the replayed
    // drawing in the mode it was drawn in (defaults to Training).
    const replayMode = pending.mode || "practice";
    pendingRef.current = { ...pending, fruit, mode: replayMode };
    setActiveMode(replayMode);
    setSelectedFruit(fruit);
    setRestoredStrokes(pending.strokes);
    setStrokeCount(pending.strokes.length);
    setStep("draw");
  }, [isSignedIn]);

  // The replay only makes sense once the canvas is mounted — if the user
  // navigated to another step, fall back to the normal mode picker.
  useEffect(() => {
    if (step !== "draw" && restoringPending && !pendingRef.current) {
      setRestoringPending(false);
    }
  }, [step, restoringPending]);

  // Load the signed-in user's drawing allowance from the database.
  useEffect(() => {
    if (!isSignedIn) {
      setUsage(null);
      return undefined;
    }
    let alive = true;
    fetchDrawingUsage()
      .then((data) => alive && setUsage(data))
      .catch(() => { });
    return () => { alive = false; };
  }, [isSignedIn, mode]);

  // Signed-in accounts are unlimited; only signed-out guests are capped (3 draws).
  const unlimited = isSignedIn && Boolean(usage) && usage.unlimited === true;
  const modeRemaining = isSignedIn && usage && !unlimited ? (usage.remaining?.[effectiveCurrentMode] ?? null) : null;
  const modeLimit = !unlimited ? (usage?.limits?.[effectiveCurrentMode] ?? null) : null;
  const modeFull = !unlimited && modeRemaining !== null && modeRemaining <= 0;
  const modeDrawn = isSignedIn && usage?.used && effectiveCurrentMode ? (usage.used[effectiveCurrentMode] ?? 0) : null;

  const handleStrokeCountChange = useCallback((count) => {
    setStrokeCount(count);
    if (count > 0 && presentedRef.current) {
      presentedRef.current = false;
      setSubmitted(false);
      if (!isSignedIn) setGuestPromptOpen(false);
    }
  }, [isSignedIn]);

  const submitDrawing = useCallback(async ({ strokes = null, fruit = null, modeOverride = null } = {}) => {
    setSubmitting(true);
    setSubmitError("");
    const targetFruit = fruit ?? selectedFruit;
    const drawMode = modeOverride ?? effectiveCurrentMode;
    try {
      let pred = null;
      let imageBlob = null;
      let drawingSnapshot = null;
      const canvasEl = canvasRef.current?.getCanvas?.();

      if (canvasEl && targetFruit) {
        try {
          pred = await predictFruitFromElement(canvasEl, { targetFruit: targetFruit.id });
          setPrediction(pred);
          setCoachingTips(buildCoachingTips({ evaluation: pred.evaluation, colorAnalysis: pred.colorAnalysis, targetFruit: targetFruit.id }));
        } catch (err) {
          console.warn("Prediction skipped:", err.message);
        }
        try {
          // Snapshot the drawing so the report can show it next to the real fruit.
          drawingSnapshot = canvasEl.toDataURL("image/png");
        } catch {
          drawingSnapshot = null;
        }
        setDrawingImage(drawingSnapshot);
        try {
          imageBlob = await canvasRef.current.toBlob("image/png");
        } catch {
          imageBlob = null;
        }
      }

      // Guest drawings only count one of the 3 free tries, so when the first
      // one is replayed after signup we record it under Training mode.
      const effectiveMode = modeOverride ?? drawMode ?? (strokes ? "practice" : mode);

      const toolsUsed = {};
      const colorsUsed = {};
      if (Array.isArray(strokes)) {
        for (const s of strokes) {
          if (s?.tool) toolsUsed[s.tool] = (toolsUsed[s.tool] || 0) + 1;
          if (s?.color && s.tool !== "eraser") {
            const c = String(s.color).toLowerCase();
            colorsUsed[c] = (colorsUsed[c] || 0) + 1;
          }
        }
      }

      const reportPayload = pred
        ? {
          target_fruit: targetFruit?.id ?? "",
          predicted_fruit: pred.predicted.id,
          predicted_label: pred.predicted.label,
          confidence: pred.predicted.confidencePct,
          rating: pred.evaluation.rating,
          tier: pred.evaluation.tier,
          level: pred.evaluation.level,
          matched_target: Boolean(pred.evaluation.matchedTarget),
          is_colorful: Boolean(pred.colorAnalysis.isColorful),
          color_label: pred.colorAnalysis.dominantColorLabel,
          saturation: pred.colorAnalysis.meanSaturation,
          message: pred.evaluation.message,
          tools_used: toolsUsed,
          colors_used: colorsUsed,
          strokes,
        }
        : null;

      const result = await recordDrawingUsage(effectiveMode, { imageBlob, report: reportPayload });
      setUsage(result);
      setImprovementDelta(typeof result.improvement_delta === "number" ? result.improvement_delta : null);
      presentedRef.current = true;
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }, [effectiveCurrentMode, selectedFruit, mode]);

  // Replay the guest's pending drawing right after they sign in.
  const submitDrawingRef = useRef(submitDrawing);
  submitDrawingRef.current = submitDrawing;
  const replayingRef = useRef(false);
  useEffect(() => {
    if (!restoringPending || !restoredStrokes || replayingRef.current) return;
    replayingRef.current = true;
    // Wait for DrawingCanvas to mount & paint the restored strokes.
    const timer = setTimeout(() => {
      const pending = pendingRef.current;
      pendingRef.current = null;
      setRestoringPending(false);
      replayingRef.current = false;
      submitDrawingRef.current({
        strokes: pending?.strokes ?? null,
        fruit: pending?.fruit ?? selectedFruit,
        modeOverride: pending?.mode ?? "practice",
      });
    }, 500);
    return () => {
      clearTimeout(timer);
      replayingRef.current = false;
    };
  }, [restoringPending, restoredStrokes, selectedFruit]);

  const handleSubmit = async () => {
    // Guest flow: they can draw 3 fruits; on Submit ask them to sign up to see
    // their drawing level & feedback — the drawing is saved and tracked after.
    if (!isSignedIn) {
      if (guestRemaining <= 0) {
        onRequireAuth?.();
        return;
      }
      const next = addGuestDraw();
      setGuestDraws(next);
      // Stash the drawing so it is analysed & tracked right after sign-up/login.
      const savedStrokes = canvasRef.current?.getStrokes?.() ?? [];
      savePendingDrawing({
        fruitId: selectedFruit?.id ?? null,
        fruitName: selectedFruit?.name ?? null,
        mode: effectiveCurrentMode ?? "practice",
        strokes: savedStrokes,
        createdAt: Date.now(),
      });
      presentedRef.current = true;
      setSubmitted(true);
      setGuestPromptOpen(true);
      return;
    }

    await submitDrawing();
  };

  const resetForNext = (nextStep) => {
    presentedRef.current = false;
    setStrokeCount(0);
    setSubmitted(false);
    setGuestPromptOpen(false);
    setPrediction(null);
    setDrawingImage(null);
    setCoachingTips([]);
    setImprovementDelta(null);
    setSubmitError("");
    setRestoredStrokes(null);
    pendingRef.current = null;
    if (nextStep === "bonus") {
      setSelectedFruit(randomFruit());
      setStep("ready");
    } else {
      setSelectedFruit(null);
      setStep("fruit");
    }
  };

  const chooseFruit = (fruit) => {
    presentedRef.current = false;
    setSelectedFruit(fruit);
    setStrokeCount(0);
    setSubmitted(false);
    setGuestPromptOpen(false);
    setPrediction(null);
    setDrawingImage(null);
    setCoachingTips([]);
    setImprovementDelta(null);
    setRestoredStrokes(null);
    pendingRef.current = null;
    setStep("ready");
  };

  const changeFruit = () => resetForNext("fruit");
  const surpriseAgain = () => resetForNext("bonus");

  const modeDetails = DRAWING_MODES.find((item) => item.id === effectiveCurrentMode);
  const article = selectedFruit && /^[aeiou]/i.test(selectedFruit.name) ? "an" : "a";
  const canvasTitle = selectedFruit ? `${selectedFruit.name} drawing` : "Fruit drawing";

  const guestLocked = guestLimitReached && !isSignedIn;

  return (
    <main className="page-content sketch-page">
      <h1 className="visually-hidden">FruitSketch — Learn to Draw Fruits Online</h1>
      {submitted && <Confetti />}
      {guestLocked ? (
        <div className="guest-lock-banner" role="status">
          <span>🎨 You&apos;ve used all <strong>{GUEST_DRAW_LIMIT}</strong> free drawings — <strong>sign up (free)</strong> to unlock unlimited drawing &amp; your AI drawing report.</span>
          <Link to="/signup" className="guest-trial-cta">Sign up free →</Link>
          <Link to="/login" className="guest-trial-cta is-quiet">Sign in</Link>
        </div>
      ) : (
        !isSignedIn && (
          <div className="guest-trial-banner" role="status">
            <span>✨ Free trial: <strong>{guestRemaining}</strong> of {GUEST_DRAW_LIMIT} drawings left</span>
            <span className="guest-trial-sub">Sign up to see your level &amp; keep drawing as much as you want.</span>
            <Link to="/signup" className="guest-trial-cta">Sign up free →</Link>
          </div>
        )
      )}
      <div className={`sketch-layout${guestLocked ? " is-guest-locked" : ""}${submitted && step === "draw" ? " is-result" : ""}`} inert={guestLocked ? "" : undefined}>
        {step === "draw" && selectedFruit && modeDetails ? (
          !submitted ? (
            <DrawingCanvas
              ref={canvasRef}
              title={canvasTitle}
              mode={effectiveCurrentMode}
              fruit={selectedFruit}
              initialStrokes={restoredStrokes}
              onStrokeCountChange={handleStrokeCountChange}
            >
              {unlimited && (
                <div className="mode-allowance is-unlimited">
                  ♾ Unlimited drawings · {modeDrawn ?? 0} tracked
                </div>
              )}
              {!unlimited && modeLimit !== null && (
                <div className={`mode-allowance${modeFull ? " is-full" : ""}`}>
                  {modeFull
                    ? `✅ All ${modeLimit} drawings used. Pick another mode.`
                    : `🎨 ${modeRemaining} of ${modeLimit} drawings left`}
                </div>
              )}

              {(modeFull || strokeCount > 0) && (
                <div className="submit-panel">
                  {modeFull ? (
                    <>
                      <p>All drawings used in {modeDetails.label}.</p>
                      <Link to="/profile" className="button button-primary">View progress →</Link>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="submit-button"
                        disabled={submitting}
                        onClick={handleSubmit}
                      >
                        {submitting ? "Checking your drawing…" : "Submit drawing ✨"}
                      </button>
                      {isSignedIn && submitError && <p className="form-error" role="alert">{submitError}</p>}
                    </>
                  )}
                </div>
              )}
            </DrawingCanvas>
          ) : (
            <section className="result-screen" aria-live="polite" aria-label="Drawing result">
              <div className="result-card">
                {submitting ? (
                  <div className="result-loading">
                    <span className="result-spinner" aria-hidden="true" />
                    <h2>Checking your drawing…</h2>
                    <p>{restoringPending ? "Welcome back! Your saved drawing is being checked." : "Reading your sketch and scoring it with AI."}</p>
                  </div>
                ) : isSignedIn && prediction ? (
                  <>
                    <DrawingReport
                      result={prediction}
                      drawingImage={drawingImage}
                      improvementDelta={improvementDelta}
                      targetFruit={selectedFruit}
                      coachingTips={coachingTips}
                      modeLabel={modeDetails?.label ?? ""}
                      footerAction={
                        <>
                          <p className="submit-confirmation" role="status">
                            Saved to your profile · {unlimited
                              ? "unlimited drawings"
                              : modeRemaining !== null
                                ? `${modeRemaining} left in ${modeDetails.label}`
                                : ""}
                          </p>
                          <div className="result-actions">
                            <button
                              type="button"
                              className="button button-primary"
                              onClick={() => (effectiveCurrentMode === "bonus" ? surpriseAgain() : changeFruit())}
                            >
                              Draw another
                            </button>
                            <Link to="/profile" className="button button-light">View progress</Link>
                          </div>
                        </>
                      }
                    />
                  </>
                ) : (
                  <>
                    <div className="result-head">
                      <p className="eyebrow">DRAWING SUBMITTED</p>
                      <h2>Nice drawing! 🌟</h2>
                      <p className="result-meta">
                        {guestRemaining > 0
                          ? `${guestRemaining} free ${guestRemaining === 1 ? "try" : "tries"} left.`
                          : "That was your last free try."}
                      </p>
                    </div>
                    <div className="guest-submit-prompt">
                      <h3>🌟 Sign up to see your drawing level</h3>
                      <ul>
                        <li>See your AI drawing score</li>
                        <li>Get tips to improve</li>
                        <li>Draw unlimited — free</li>
                      </ul>
                      <div className="guest-submit-actions">
                        <Link to="/signup" className="button button-primary">Sign up free →</Link>
                        <Link to="/login" className="button button-secondary">Sign in</Link>
                      </div>
                    </div>
                    <div className="result-actions">
                      {guestRemaining > 0 && (
                        <button
                          type="button"
                          className="button button-secondary"
                          onClick={() => (effectiveCurrentMode === "bonus" ? surpriseAgain() : changeFruit())}
                        >
                          Keep drawing ({guestRemaining} free left)
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </section>
          )
        ) : (
          <>
            <CanvasPlaceholder
              message={
                step === "mode"
                  ? "Pick a mode to start drawing."
                  : step === "fruit"
                    ? "Pick a fruit to draw."
                    : "Ready! Press Start Drawing."
              }
            />
            <aside className="setup-panel">
              {step === "mode" && (
                <>
                  <div className="learn-hero-blurb">
                    <span className="eyebrow">LEARN TO DRAW</span>
                    <h2>Draw a fruit. Get your score.</h2>
                    <p>Draw with a fruit drawing. Get an AI score. Track progress.</p>
                  </div>
                  <ModePicker onSelect={onSelectMode} usage={usage} isSignedIn={isSignedIn} guestRemaining={isSignedIn ? null : guestRemaining} />
                </>
              )}
              {step === "fruit" && <FruitPicker mode={effectiveCurrentMode} onSelect={chooseFruit} />}
              {step === "ready" && selectedFruit && modeDetails && (
                <section className="setup-section target-setup" aria-live="polite">
                  <p className="setup-step">{modeDetails.label.toUpperCase()} MODE</p>
                  {effectiveCurrentMode === "practice" ? (
                    <>
                      <div className="setup-reference is-real-photo">
                        <selectedFruit.Art />
                      </div>
                      <p className="setup-description">{selectedFruit.note}</p>
                      {selectedFruit.steps?.length > 0 && (
                        <ol className="fruit-steps-list">
                          {selectedFruit.steps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      )}
                    </>
                  ) : (
                    <p className="target-instruction">
                      {effectiveCurrentMode === "bonus" ? "Surprise fruit!" : "Your challenge:"}
                      <strong>
                        {effectiveCurrentMode === "bonus"
                          ? `${article} ${selectedFruit.name}`
                          : `Draw the ${selectedFruit.name}`}
                      </strong>
                      {effectiveCurrentMode === "test" && "Draw it from memory, then hit Submit to see your drawing level!"}
                      {effectiveCurrentMode === "bonus" && "Draw it without peeking, then submit to unlock your score!"}
                    </p>
                  )}
                  <div className="fruit-name-label">{selectedFruit.name}</div>
                  {modeFull ? (
                    <p className="limit-note">
                      You’ve used all {modeLimit} drawings in {modeDetails.label} mode. Pick another mode to keep going!
                    </p>
                  ) : (
                    <button type="button" className="start-drawing-button" onClick={() => setStep("draw")}>
                      Start Drawing 🎨
                    </button>
                  )}
                  {effectiveCurrentMode === "bonus" ? (
                    <button type="button" className="text-button" onClick={surpriseAgain}>Surprise me again</button>
                  ) : (
                    <button type="button" className="text-button" onClick={changeFruit}>Choose another fruit</button>
                  )}
                </section>
              )}
            </aside>
          </>
        )}
      </div>
      {guestLocked && (
        <section className="auth-gate-card guest-gate-overlay" aria-label="Sign up to keep drawing">
          <div className="gate-icon" aria-hidden="true">🎨</div>
          <h2>Sign up now to see your drawing level!</h2>
          <p>
            You&apos;ve completed your {GUEST_DRAW_LIMIT} free drawings — awesome work!
            Create a free account to see your AI drawing report, track your improvement,
            and keep learning to draw with us.
          </p>
          <div className="contribute-auth-actions">
            <Link to="/signup" className="button button-primary">Sign up free →</Link>
            <Link to="/login" className="button button-secondary">Sign in</Link>
          </div>
          <p className="guest-trial-note">Free forever · learn step by step · track every sketch</p>
        </section>
      )}
    </main>
  );
}
