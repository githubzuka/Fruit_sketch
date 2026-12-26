import { FruitPhoto } from "./FruitArt";

export default function PredictionCard({ result, improvementDelta = null, compact = false, targetFruit = null }) {
  if (!result) return null;

  const { predicted, top3, colorAnalysis, evaluation } = result;

  return (
    <section
      className={`prediction-card tier-${evaluation.tier}${compact ? " is-compact" : ""}`}
      aria-live="polite"
      aria-label="Drawing prediction report"
    >
      <div className="prediction-head">
        <div className="prediction-main">
          <span className="prediction-photo" aria-hidden="true">
            <FruitPhoto id={predicted.id} alt={`${predicted.label} photo`} />
          </span>
          <div>
            <p className="prediction-kicker">AI DRAWING REPORT</p>
            <h3 className="prediction-name">{predicted.label}</h3>
          </div>
        </div>
        <div className="prediction-score">
          <strong>{predicted.confidencePct}%</strong>
          <span className={`prediction-rating tier-${evaluation.tier}`}>
            <span aria-hidden="true">{evaluation.emoji}</span> {evaluation.rating}
          </span>
        </div>
      </div>

      {evaluation.level && (
        <div className="prediction-level-row">
          <span className="level-pill">
            <span aria-hidden="true">{evaluation.levelEmoji || "🎨"}</span> Drawing Level: <strong>{evaluation.level}</strong>
          </span>
          {improvementDelta !== null && (
            <span className={`delta-pill${improvementDelta > 0 ? " is-up" : improvementDelta < 0 ? " is-down" : ""}`}>
              {improvementDelta > 0
                ? `📈 +${improvementDelta}% improvement!`
                : improvementDelta === 0
                  ? "➡️ Steady score"
                  : `${improvementDelta}% vs last try`}
            </span>
          )}
        </div>
      )}

      {evaluation.targetLabel && (
        <p className={`prediction-match${evaluation.matchedTarget ? " is-match" : " is-miss"}`}>
          {evaluation.matchedTarget
            ? `🎉 Yeah, you made it right! Target: ${evaluation.targetLabel}`
            : `🎯 Target was ${evaluation.targetLabel} · Closest match: ${predicted.label}`}
        </p>
      )}

      <p className="prediction-motivation">{evaluation.message}</p>

      <div className="prediction-color-row">
        <span className={`color-badge${colorAnalysis.isColorful ? " is-colorful" : " is-sketch"}`}>
          {colorAnalysis.isColorful ? "🌈 Colorful" : "✏️ Non-colored / Sketch"}
        </span>
        <span className="color-meta">
          {colorAnalysis.dominantColorLabel} · Sat {colorAnalysis.meanSaturation}
        </span>
      </div>

      <div className="prediction-top-list" aria-label="Top predictions">
        {top3.map((item) => (
          <div key={item.id} className="prediction-bar-row">
            <span className="prediction-bar-label">
              <span className="prediction-bar-photo" aria-hidden="true">
                <FruitPhoto id={item.id} alt="" />
              </span>
              {item.label}
            </span>
            <div className="prediction-bar-track" aria-hidden="true">
              <span style={{ width: `${Math.max(2, item.confidencePct)}%` }} />
            </div>
            <strong className="prediction-bar-pct">{item.confidencePct}%</strong>
          </div>
        ))}
      </div>

      {targetFruit?.Art && (
        <div className="prediction-target-ref">
          <span>Compare with the real {targetFruit.name}:</span>
          <span className="prediction-target-photo">
            <targetFruit.Art />
          </span>
        </div>
      )}
    </section>
  );
}
