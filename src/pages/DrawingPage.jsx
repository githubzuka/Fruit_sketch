import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import DrawingCanvas from "../components/DrawingCanvas";
import FruitPicker from "../components/FruitPicker";
import ModePicker from "../components/ModePicker";
import { DRAWING_MODES, FRUITS } from "../data/fruits";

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

export default function DrawingPage({ mode, onSelectMode }) {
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

  const handleStrokeCountChange = useCallback((count) => {
    setStrokeCount(count);
    if (count > 0) setSubmitted(false);
  }, []);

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

  return (
    <main className="page-content sketch-page">
      <h1 className="visually-hidden">FruitSketch — Draw Fruit Sketches Online</h1>
      {submitted && <Confetti />}
      <div className="sketch-layout">
        {step === "draw" && selectedFruit && modeDetails ? (
          <DrawingCanvas
            title={canvasTitle}
            mode={mode}
            fruit={selectedFruit}
            onStrokeCountChange={handleStrokeCountChange}
          >
            {strokeCount > 0 && (
              <div className="submit-panel">
                <p>{submitted ? "Your drawing is ready for your dataset." : "Finished your drawing?"}</p>
                <button
                  type="button"
                  className="submit-button"
                  disabled={submitted}
                  onClick={() => setSubmitted(true)}
                >
                  {submitted ? "Submitted ✓" : "Submit drawing"}
                </button>
                {submitted && <p className="submit-confirmation" role="status">Submitted. No prediction or training is run.</p>}
              </div>
            )}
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
              {step === "mode" && <ModePicker onSelect={onSelectMode} />}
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
                  <button type="button" className="start-drawing-button" onClick={() => setStep("draw")}>
                    Start Drawing
                  </button>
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
