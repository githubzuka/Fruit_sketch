import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import DrawingCanvas from "../components/DrawingCanvas";
import FruitPicker from "../components/FruitPicker";
import ModePicker from "../components/ModePicker";
import PredictionCard from "../components/PredictionCard";
import { DRAWING_MODES, FRUITS } from "../data/fruits";
import { fetchDrawingUsage, recordDrawingUsage } from "../data/api";
import { GUEST_DRAW_LIMIT, getGuestDraws, addGuestDraw, savePendingDrawing, getPendingDrawing, clearPendingDrawing } from "../data/guestTrial";
import { predictFruitFromElement, buildCoachingTips } from "../ml/fruitPredictor";

function randomFruit() {
  return FRUITS[Math.floor(Math.random() * FRUITS.length)];
}

const CONFETTI = ["🍎", "🍌", "🍇", "🍓", "⭐", "✨", "🍉", "🍐"];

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
          {p.emoji}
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
  const [usage, setUsage] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [prediction, setPrediction] = useState(null);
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

  const modeRemaining = effectiveCurrentMode && usage ? usage.remaining?.[effectiveCurrentMode] : null;
  const modeLimit = usage?.limits?.[effectiveCurrentMode] ?? null;
  const modeFull = modeRemaining !== null && modeRemaining <= 0;

  const handleStrokeCountChange = useCallback((count) => {
    setStrokeCount(count);
    if (count > 0) {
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
          imageBlob = await canvasRef.current.toBlob("image/png");
        } catch {
          imageBlob = null;
        }
      }

      // Guest drawings only count one of the 3 free tries, so when the first
      // one is replayed after signup we record it under Training mode.
      const effectiveMode = modeOverride ?? drawMode ?? (strokes ? "practice" : mode);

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
          strokes,
        }
        : null;

      const result = await recordDrawingUsage(effectiveMode, { imageBlob, report: reportPayload });
      setUsage(result);
      setImprovementDelta(typeof result.improvement_delta === "number" ? result.improvement_delta : null);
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
      setSubmitted(true);
      setGuestPromptOpen(true);
      return;
    }

    await submitDrawing();
  };

  const resetForNext = (nextStep) => {
    setStrokeCount(0);
    setSubmitted(false);
    setGuestPromptOpen(false);
    setPrediction(null);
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
    setSelectedFruit(fruit);
    setStrokeCount(0);
    setSubmitted(false);
    setGuestPromptOpen(false);
    setPrediction(null);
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

  if (guestLimitReached && !isSignedIn) {
    return (
      <main className="page-content sketch-page">
        <h1 className="visually-hidden">FruitSketch — Learn to Draw Fruits Online</h1>
        <section className="auth-gate-card">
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
      </main>
    );
  }

  return (
    <main className="page-content sketch-page">
      <h1 className="visually-hidden">FruitSketch — Learn to Draw Fruits Online</h1>
      {submitted && <Confetti />}
      {!isSignedIn && (
        <div className="guest-trial-banner" role="status">
          <span>✨ Free trial: <strong>{guestRemaining}</strong> of {GUEST_DRAW_LIMIT} drawings left — sign up when you submit to see your drawing level!</span>
          <Link to="/signup" className="guest-trial-cta">Sign up free →</Link>
        </div>
      )}
      <div className="sketch-layout">
        {step === "draw" && selectedFruit && modeDetails ? (
          <DrawingCanvas
            ref={canvasRef}
            title={canvasTitle}
            mode={effectiveCurrentMode}
            fruit={selectedFruit}
            initialStrokes={restoredStrokes}
            onStrokeCountChange={handleStrokeCountChange}
          >
            {modeLimit !== null && (
              <div className={`mode-allowance${modeFull ? " is-full" : ""}`}>
                {modeFull
                  ? `✅ You’ve used all ${modeLimit} drawings in ${modeDetails.label} mode.`
                  : `🎨 ${modeRemaining} of ${modeLimit} drawings left in ${modeDetails.label} mode`}
              </div>
            )}

            {modeFull && !submitted ? (
              <div className="submit-panel">
                <p>Great job! View your progress &amp; reports in your profile.</p>
                <Link to="/profile" className="button button-primary">View my progress</Link>
              </div>
            ) : strokeCount > 0 ? (
              <div className="submit-panel">
                <p>
                  {submitting
                    ? restoringPending
                      ? "Welcome back! Checking your saved drawing…"
                      : "Checking your drawing…"
                    : submitted
                      ? isSignedIn
                        ? "Saved with your AI drawing report! 🎉"
                        : "Awesome drawing! 🌟"
                      : "Finished drawing? Submit to check your drawing level!"}
                </p>

                {!submitted && (
                  <button
                    type="button"
                    className="submit-button"
                    disabled={submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? "Checking your drawing…" : "Submit drawing ✨"}
                  </button>
                )}

                {!isSignedIn && guestPromptOpen && (
                  <div className="guest-submit-prompt" role="dialog" aria-label="Sign up to see your drawing level">
                    <h3>🌟 Sign up to see your drawing level &amp; feedback!</h3>
                    <p>
                      Create a free account and we&apos;ll instantly check this drawing, tell you
                      how to make it even better (colour, shading, outline…) and track your progress.
                    </p>
                    <div className="guest-submit-actions">
                      <Link to="/signup" className="button button-primary">Sign up now →</Link>
                      <Link to="/login" className="button button-secondary">Sign in</Link>
                    </div>
                    {guestRemaining > 0 && (
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => (effectiveCurrentMode === "bonus" ? surpriseAgain() : changeFruit())}
                      >
                        Keep drawing ({guestRemaining} free left)
                      </button>
                    )}
                  </div>
                )}

                {isSignedIn && submitted && prediction && (
                  <>
                    <PredictionCard
                      result={prediction}
                      improvementDelta={improvementDelta}
                      targetFruit={selectedFruit}
                      compact
                    />
                    {coachingTips.length > 0 && (
                      <div className="coaching-tips" role="note" aria-label="How to make your drawing even better">
                        <strong>Make it even better next time:</strong>
                        <ul>
                          {coachingTips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="submit-confirmation" role="status">
                      Saved to your profile!{" "}
                      {modeRemaining !== null ? `${modeRemaining} drawing${modeRemaining === 1 ? "" : "s"} left in this mode.` : ""}
                    </p>
                    <div className="submit-next-actions">
                      <Link to="/profile" className="button button-primary">View my report in profile</Link>
                      {!modeFull && (
                        <button
                          type="button"
                          className="button button-secondary"
                          onClick={() => (effectiveCurrentMode === "bonus" ? surpriseAgain() : changeFruit())}
                        >
                          Draw another
                        </button>
                      )}
                    </div>
                  </>
                )}

                {submitError && <p className="form-error" role="alert">{submitError}</p>}
              </div>
            ) : null}
          </DrawingCanvas>
        ) : (
          <>
            <CanvasPlaceholder
              message={
                step === "mode"
                  ? "Pick a learning mode to begin!"
                  : step === "fruit"
                    ? "Choose a real fruit picture to draw!"
                    : "Ready to draw? Press Start Drawing!"
              }
            />
            <aside className="setup-panel">
              {step === "mode" && (
                <>
                  <div className="learn-hero-blurb">
                    <span className="eyebrow">LEARN TO DRAW</span>
                    <h2>Draw, color &amp; level up!</h2>
                    <p>Follow real fruit photos, use fun kid-friendly tools, and submit to see your score improve over time.</p>
                  </div>
                  <ModePicker onSelect={onSelectMode} usage={usage} />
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
    </main>
  );
}
