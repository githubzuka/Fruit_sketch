import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import DrawingCanvas from "../components/DrawingCanvas";
import FruitPicker from "../components/FruitPicker";
import ModePicker from "../components/ModePicker";
import { DRAWING_MODES, FRUITS } from "../data/fruits";
import { fetchDrawingUsage, recordDrawingUsage } from "../data/api";
import { GUEST_DRAW_LIMIT, getGuestDraws, addGuestDraw } from "../data/guestTrial";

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
        <span className="placeholder-pencil" aria-hidden="true">✎</span>
        <p>{message}</p>
      </div>
    </div>
  );
}

export default function DrawingPage({ mode, onSelectMode, isSignedIn, onRequireAuth }) {
  const { state } = useLocation();
  const initialFruit = mode === "bonus"
    ? randomFruit()
    : FRUITS.find((fruit) => fruit.name === state?.fruit) ?? null;
  const [selectedFruit, setSelectedFruit] = useState(initialFruit);
  const [step, setStep] = useState(() => {
    if (!mode) return "mode";
    return mode === "bonus" || initialFruit ? "ready" : "fruit";
  });
  const [strokeCount, setStrokeCount] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [usage, setUsage] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [guestDraws, setGuestDraws] = useState(getGuestDraws);
  const guestRemaining = Math.max(0, GUEST_DRAW_LIMIT - guestDraws);
  const guestLimitReached = !isSignedIn && guestRemaining <= 0;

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

  const modeRemaining = mode && usage ? usage.remaining?.[mode] : null;
  const modeUsed = mode && usage ? usage.used?.[mode] : null;
  const modeLimit = usage?.limits?.[mode] ?? null;
  const modeFull = modeRemaining !== null && modeRemaining <= 0;

  const handleStrokeCountChange = useCallback((count) => {
    setStrokeCount(count);
    if (count > 0) setSubmitted(false);
  }, []);

  const handleSubmit = async () => {
    if (!isSignedIn) {
      // Guest trial: allow 3 drawings, then ask them to create an account.
      if (guestRemaining <= 0) {
        onRequireAuth?.();
        return;
      }
      const next = addGuestDraw();
      setGuestDraws(next);
      setSubmitted(true);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await recordDrawingUsage(mode);
      setUsage(result);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const chooseFruit = (fruit) => {
    setSelectedFruit(fruit);
    setStrokeCount(0);
    setSubmitted(false);
    setStep("ready");
  };

  const changeFruit = () => {
    setSelectedFruit(null);
    setStrokeCount(0);
    setSubmitted(false);
    setStep("fruit");
  };

  const surpriseAgain = () => {
    setSelectedFruit(randomFruit());
    setStrokeCount(0);
    setSubmitted(false);
    setStep("ready");
  };

  const modeDetails = DRAWING_MODES.find((item) => item.id === mode);
  const article = selectedFruit && /^[aeiou]/i.test(selectedFruit.name) ? "an" : "a";
  const canvasTitle = selectedFruit ? `${selectedFruit.name} drawing` : "Fruit drawing";

  if (guestLimitReached && !isSignedIn) {
    return (
      <main className="page-content sketch-page">
        <h1 className="visually-hidden">FruitSketch — Draw Fruit Sketches Online</h1>
        <section className="auth-gate-card">
          <div className="gate-icon" aria-hidden="true">🎨</div>
          <h2>You&apos;ve tried {GUEST_DRAW_LIMIT} drawings — lovely work!</h2>
          <p>
            Create a free account to keep drawing in every mode, save your sketches
            to your profile, and contribute to the dataset.
          </p>
          <div className="contribute-auth-actions">
            <Link to="/signup" className="button button-primary">Create account</Link>
            <Link to="/login" className="button button-secondary">Sign in</Link>
          </div>
          <p className="guest-trial-note">Free forever · no card needed</p>
        </section>
      </main>
    );
  }

  return (
    <main className="page-content sketch-page">
      <h1 className="visually-hidden">FruitSketch — Draw Fruit Sketches Online</h1>
      {submitted && <Confetti />}
      {!isSignedIn && (
        <div className="guest-trial-banner" role="status">
          <span>✨ Free trial: <strong>{guestRemaining}</strong> of {GUEST_DRAW_LIMIT} drawings left</span>
          <Link to="/signup" className="guest-trial-cta">Sign up to unlock everything →</Link>
        </div>
      )}
      <div className="sketch-layout">
        {step === "draw" && selectedFruit && modeDetails ? (
          <DrawingCanvas
            title={canvasTitle}
            mode={mode}
            fruit={selectedFruit}
            submitted={submitted}
            onStrokeCountChange={handleStrokeCountChange}
          >
            {modeLimit !== null && (
              <div className={`mode-allowance${modeFull ? " is-full" : ""}`}>
                {modeFull
                  ? `✅ You’ve used all ${modeLimit} drawings in ${modeDetails.label} mode.`
                  : `🎨 ${modeRemaining} of ${modeLimit} drawings left in ${modeDetails.label} mode`}
              </div>
            )}
            {modeFull ? (
              <div className="submit-panel">
                <p>Great job! Come back to try another mode.</p>
                <Link to="/profile" className="button button-primary">View my profile</Link>
              </div>
            ) : strokeCount > 0 ? (
              <div className="submit-panel">
                <p>{submitted ? "Your drawing has been saved." : "Finished your drawing?"}</p>
                <button
                  type="button"
                  className="submit-button"
                  disabled={submitted || submitting}
                  onClick={handleSubmit}
                >
                  {submitted ? "Submitted ✓" : submitting ? "Saving…" : "Submit drawing"}
                </button>
                {submitted && (
                  <p className="submit-confirmation" role="status">
                    {isSignedIn
                      ? `Saved to your account. ${modeRemaining !== null ? `${modeRemaining} drawing${modeRemaining === 1 ? "" : "s"} left in this mode.` : ""}`
                      : `Nice drawing! ${guestRemaining} free ${guestRemaining === 1 ? "drawing" : "drawings"} left — sign up to save your work.`}
                  </p>
                )}
                {!isSignedIn && submitted && guestRemaining > 0 && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      if (mode === "bonus") {
                        surpriseAgain();
                      } else {
                        changeFruit();
                      }
                    }}
                  >
                    Draw another ({guestRemaining} left)
                  </button>
                )}
                {!isSignedIn && submitted && (
                  <Link to="/signup" className="button button-primary">Save my work — sign up</Link>
                )}
                {isSignedIn && submitted && !modeFull && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => {
                      if (mode === "bonus") {
                        surpriseAgain();
                      } else {
                        changeFruit();
                      }
                    }}
                  >
                    Draw another
                  </button>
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
                  ? "Choose a mode to begin."
                  : step === "fruit"
                    ? "Choose a fruit from the panel."
                    : "Press Start Drawing when you’re ready."
              }
            />
            <aside className="setup-panel">
              {step === "mode" && <ModePicker onSelect={onSelectMode} usage={usage} />}
              {step === "fruit" && <FruitPicker mode={mode} onSelect={chooseFruit} />}
              {step === "ready" && selectedFruit && modeDetails && (
                <section className="setup-section target-setup" aria-live="polite">
                  <p className="setup-step">{modeDetails.label.toUpperCase()} MODE</p>
                  {mode === "practice" ? (
                    <>
                      <div className={`setup-reference tone-${selectedFruit.tone}`}>
                        <selectedFruit.Art />
                      </div>
                      <p className="setup-description">Look at the picture, then draw it beside your canvas.</p>
                    </>
                  ) : (
                    <p className="target-instruction">
                      {mode === "bonus" ? "Surprise fruit!" : "Your challenge:"}
                      <strong>
                        {mode === "bonus"
                          ? `${article} ${selectedFruit.name}`
                          : `Draw the ${selectedFruit.name}`}
                      </strong>
                      {mode === "test" && "Draw it from memory. The picture stays hidden!"}
                      {mode === "bonus" && "Draw it without a picture!"}
                    </p>
                  )}
                  <div className="fruit-name-label">{selectedFruit.name}</div>
                  {modeFull ? (
                    <p className="limit-note">
                      You’ve used all {modeLimit} drawings in {modeDetails.label} mode. Pick another mode to keep going!
                    </p>
                  ) : (
                    <button type="button" className="start-drawing-button" onClick={() => setStep("draw")}>
                      Start Drawing
                    </button>
                  )}
                  {mode === "bonus" ? (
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
