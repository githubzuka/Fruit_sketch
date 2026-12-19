import { DRAWING_MODES } from "../data/fruits";

export default function ModePicker({ onSelect, usage }) {
  return (
    <section className="setup-section" aria-labelledby="mode-picker-title">
      <p className="setup-step">STEP 1</p>
      <h2 id="mode-picker-title">Choose a mode</h2>
      <div className="mode-options">
        {DRAWING_MODES.map((mode) => {
          const remaining = usage?.remaining?.[mode.id];
          const limit = usage?.limits?.[mode.id];
          const full = remaining === 0;
          return (
            <button
              type="button"
              className={`mode-option mode-option-${mode.tone}${full ? " is-used" : ""}`}
              key={mode.id}
              onClick={() => onSelect(mode.id)}
            >
              <span className="mode-option-emoji" aria-hidden="true">{mode.emoji}</span>
              <span className="mode-option-copy">
                <strong>{mode.label} mode</strong>
                <small>{mode.hint}</small>
                {limit !== undefined && remaining !== undefined && (
                  <span className={`mode-remaining${full ? " is-full" : ""}`}>
                    {full ? `All ${limit} drawings used` : `${remaining} of ${limit} drawings left`}
                  </span>
                )}
              </span>
              <span className="mode-option-arrow" aria-hidden="true">›</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
