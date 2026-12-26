import { useEffect, useState } from "react";
import { predictSketch } from "../data/api";

export default function AiGuess({ canvasRef, strokes, target }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // An old answer no longer applies once the drawing changes.
  useEffect(() => {
    setResult(null);
    setError("");
  }, [strokes]);

  const guess = () => {
    setBusy(true);
    setError("");
    canvasRef.current.toBlob(async (blob) => {
      try {
        setResult(await predictSketch(blob));
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    }, "image/png");
  };

  const percent = result ? Math.round(result.confidence * 100) : 0;

  return (
    <div className="submit-panel">
      <button type="button" className="submit-button" onClick={guess} disabled={busy || !strokes.length}>
        {busy ? "Thinking…" : "🤖 Guess my drawing"}
      </button>
      {result && (
        <p role="status">
          {percent < 50
            ? `Hmm, not sure. Maybe a ${result.prediction}?`
            : result.prediction === target
              ? `🎉 Yes! That’s a ${target} (${percent}% sure)`
              : `I think it’s a ${result.prediction} (${percent}% sure). Keep trying!`}
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
