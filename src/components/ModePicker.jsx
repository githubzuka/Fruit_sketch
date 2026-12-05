import { DRAWING_MODES } from "../data/fruits";

export default function ModePicker({ onSelect }) {
  return (
    <section className="setup-section" aria-labelledby="mode-picker-title">
      <p className="setup-step">STEP 1</p>
      <h2 id="mode-picker-title">Choose a mode</h2>
      <div className="mode-options">
        {DRAWING_MODES.map((mode) => (
          <button
            type="button"
            className={`mode-option mode-option-${mode.tone}`}
            key={mode.id}
            onClick={() => onSelect(mode.id)}
          >
            <span className="mode-option-emoji" aria-hidden="true">{mode.emoji}</span>
            <span className="mode-option-copy">
              <strong>{mode.label} mode</strong>
              <small>{mode.hint}</small>
            </span>
            <span className="mode-option-arrow" aria-hidden="true">›</span>
          </button>
        ))}
      </div>
    </section>
  );
}
