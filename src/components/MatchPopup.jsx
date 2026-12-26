import { useEffect, useState } from "react";
import { predictSketch } from "../data/api";

// Big "how close was it?" card shown over the board.
export default function MatchPopup({ canvasRef, target, onClose }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    canvasRef.current.toBlob(async (blob) => {
      try {
        const data = await predictSketch(blob);
        if (alive) setResult(data);
      } catch (err) {
        if (alive) setError(err.message);
      }
    }, "image/png");
    return () => { alive = false; };
  }, [canvasRef]);

  const percent = result ? Math.round((result.scores[target] ?? 0) * 100) : null;
  const message =
    percent >= 80 ? "Amazing! 🎉" : percent >= 50 ? "Great job! 👍" : "Keep practising! ✏️";

  return (
    <div style={overlay} role="dialog" aria-label="Match score">
      <div style={card} role="status">
        {error ? (
          <p style={{ fontSize: 20 }}>{error}</p>
        ) : percent === null ? (
          <p style={{ fontSize: 28 }}>Checking your drawing…</p>
        ) : (
          <>
            <div style={big}>{percent}%</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{target} match</div>
            <p style={{ fontSize: 22 }}>{message}</p>
            {percent < 50 && result.prediction !== target && (
              <p>The AI thinks it looks more like a {result.prediction}.</p>
            )}
          </>
        )}
        <button type="button" className="button button-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

const overlay = {
  position: "fixed", inset: 0, zIndex: 1000, display: "flex",
  alignItems: "center", justifyContent: "center", background: "rgba(40,30,60,.35)",
};
const card = {
  background: "#fff", color: "#2e265e", borderRadius: 24, padding: "24px 40px",
  textAlign: "center", maxWidth: "90%", boxShadow: "0 16px 40px rgba(0,0,0,.3)",
};
const big = { fontSize: "clamp(72px, 12vw, 140px)", fontWeight: 900, lineHeight: 1, color: "#5a4db4" };
