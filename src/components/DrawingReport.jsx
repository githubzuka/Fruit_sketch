/**
 * DrawingReport — the full "AI Drawing Report" shown after a drawing is
 * submitted. Shows the user's drawing side by side with the real fruit photo,
 * a similarity breakdown, top-3 AI predictions, colour analysis, coaching
 * tips and a progress row — with a professional, printable, mobile-friendly
 * layout and schema.org structured data (ItemList) for SEO.
 */
import { useMemo } from "react";
import { FruitPhoto } from "./FruitArt";

export function reportScoreFor(result) {
  if (!result) return 0;
  const { predicted, colorAnalysis, evaluation } = result;
  const conf = Math.max(0, Math.min(100, predicted?.confidencePct ?? 0));
  const targetOk = evaluation?.matchedTarget !== false;
  // 70% model confidence + up to 15 points for hitting the target + 15 for colour
  const colorBonus = colorAnalysis?.isColorful ? 15 : 5;
  const targetBonus = targetOk ? 15 : 0;
  return Math.max(0, Math.min(100, Math.round(conf * 0.7 + targetBonus + colorBonus)));
}

function scoreMessage(score) {
  if (score >= 85) return "Outstanding! Your drawing matches the real fruit closely.";
  if (score >= 70) return "Great job! A clear, recognisable fruit drawing.";
  if (score >= 50) return "Good start — a little more practice will raise your score.";
  return "Every artist starts here — keep practising and your score will climb.";
}

export default function DrawingReport({
  result,
  drawingImage = null,
  targetFruit = null,
  improvementDelta = null,
  coachingTips = [],
  modeLabel = "",
  watermark = false,
  footerAction = null,
}) {
  const { predicted, top3 = [], colorAnalysis, evaluation } = result;

  const score = useMemo(() => reportScoreFor(result), [result]);
  const targetPhotoId = targetFruit?.id ?? predicted.id;
  const targetLabel = targetFruit?.name ?? evaluation?.targetLabel ?? predicted.label;

  // Small schema.org ItemList describing the ranked predictions (for SEO).
  const jsonLd = useMemo(() => {
    try {
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `AI Drawing Report — ${predicted.label} sketch`,
        description: `AI sketch analysis: top match ${predicted.label} at ${predicted.confidencePct}% confidence.`,
        itemListElement: top3.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.label,
          description: `${item.confidencePct}% match`,
        })),
      });
    } catch {
      return null;
    }
  }, [predicted, top3]);

  if (!result) return null;

  return (
    <section
      className="drawing-report"
      aria-label="AI Drawing Report"
      data-score={score}
    >
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}

      {/* ---------- Header ---------- */}
      <header className="report-head">
        <div className="report-head-main">
          <p className="eyebrow">AI DRAWING REPORT</p>
          <h2 className="report-title">
            {targetFruit ? `Your ${targetFruit.name}` : predicted.label}
            <span className="report-title-sep" aria-hidden="true"> · </span>
            <span className="report-title-score">{predicted.confidencePct}% match</span>
          </h2>
          {modeLabel && <p className="report-mode">Mode: {modeLabel}</p>}
        </div>
        <div className={`report-score-badge tier-${evaluation.tier}`}>
          <span className="report-score-emoji" aria-hidden="true">{evaluation.emoji}</span>
          <span className="report-score-text">
            <strong>{evaluation.rating}</strong>
            <small>Drawing level: {evaluation.level}</small>
          </span>
        </div>
      </header>

      {/* ---------- Side-by-side comparison ---------- */}
      <div className="report-compare" role="group" aria-label="Your drawing compared with the original">
        <figure className="report-compare-card">
          <div className="report-compare-frame report-compare-user">
            {drawingImage ? (
              <img src={drawingImage} alt={`Your ${targetLabel} drawing`} loading="lazy" decoding="async" />
            ) : (
              <span className="report-compare-empty" aria-hidden="true">🎨</span>
            )}
          </div>
          <figcaption>
            <strong>Your drawing</strong>
            <span>{colorAnalysis?.isColorful ? "Colourful" : "Sketch"} · {colorAnalysis?.dominantColorLabel}</span>
          </figcaption>
        </figure>

        <div className="report-compare-mid" aria-hidden="true">
          <span className={`report-similarity tier-${evaluation.tier}`}>{score}<small>%</small></span>
          <span className="report-similarity-label">similarity</span>
        </div>

        <figure className="report-compare-card">
          <div className="report-compare-frame report-compare-real">
            <FruitPhoto id={targetPhotoId} alt={`Real ${targetLabel} photo`} />
          </div>
          <figcaption>
            <strong>Real {targetLabel}</strong>
            <span>Reference photo</span>
          </figcaption>
        </figure>
      </div>

      <p className="report-verdict">
        {evaluation.matchedTarget === false
          ? `🎯 Target was ${targetLabel} — the AI sees it closest to a ${predicted.label}.`
          : `🎉 Yeah, you made it right! The AI recognised your ${predicted.label}.`}
      </p>
      <p className="report-score-note">{scoreMessage(score)}</p>

      {/* ---------- Score breakdown ---------- */}
      <div className="report-breakdown" aria-label="Score breakdown">
        <div className="report-metric">
          <span className="report-metric-label">AI confidence</span>
          <div className="report-meter" aria-hidden="true"><span style={{ width: `${predicted.confidencePct}%` }} /></div>
          <strong>{predicted.confidencePct}%</strong>
        </div>
        <div className="report-metric">
          <span className="report-metric-label">Overall similarity</span>
          <div className="report-meter" aria-hidden="true"><span style={{ width: `${score}%` }} /></div>
          <strong>{score}%</strong>
        </div>
        {improvementDelta !== null && (
          <div className="report-metric">
            <span className="report-metric-label">Vs last try</span>
            <strong className={improvementDelta > 0 ? "is-up" : improvementDelta < 0 ? "is-down" : ""}>
              {improvementDelta > 0 ? `+${improvementDelta}%` : improvementDelta === 0 ? "Steady" : `${improvementDelta}%`}
            </strong>
          </div>
        )}
      </div>

      {/* ---------- Top predictions ---------- */}
      <div className="report-top" aria-label="Top AI predictions">
        <h3 className="report-section-title">Top predictions</h3>
        {top3.map((item) => (
          <div key={item.id} className="report-top-row">
            <span className="report-top-label">
              <span className="report-top-photo" aria-hidden="true"><FruitPhoto id={item.id} alt="" /></span>
              {item.label}
            </span>
            <div className="report-meter" aria-hidden="true">
              <span style={{ width: `${Math.max(2, item.confidencePct)}%` }} />
            </div>
            <strong>{item.confidencePct}%</strong>
          </div>
        ))}
      </div>

      {/* ---------- Colour analysis ---------- */}
      <div className="report-colors">
        <span className={`color-badge${colorAnalysis.isColorful ? " is-colorful" : " is-sketch"}`}>
          {colorAnalysis.isColorful ? "🌈 Colorful" : "✏️ Non-colored / Sketch"}
        </span>
        <span className="color-meta">{colorAnalysis.dominantColorLabel} · Saturation {colorAnalysis.meanSaturation}</span>
      </div>

      <p className="report-motivation">{evaluation.message}</p>

      {coachingTips.length > 0 && (
        <div className="report-tips" role="note" aria-label="Tips to draw better">
          <h3 className="report-section-title">Make it even better</h3>
          <ul>
            {coachingTips.map((tip, i) => <li key={i}>{tip}</li>)}
          </ul>
        </div>
      )}

      {footerAction && <div className="report-actions">{footerAction}</div>}
      {watermark && <p className="report-watermark">FruitSketch · AI drawing report</p>}
    </section>
  );
}
