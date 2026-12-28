import { DRAWING_MODES } from "../data/fruits";

export default function ModePicker({ onSelect, usage, isSignedIn = false, guestRemaining = null }) {
  return (
    <section className="setup-section" aria-labelledby="mode-picker-title">
      <p className="setup-step">STEP 1</p>
      <h2 id="mode-picker-title">Choose a mode</h2>
      <div className="mode-options">
        {DRAWING_MODES.map((mode) => {
          const remaining = usage?.remaining?.[mode.id];
          const limit = usage?.limits?.[mode.id];
          const full = typeof remaining === "number" && remaining <= 0;
          const unlimited = isSignedIn && (usage?.unlimited || limit === null || limit === undefined);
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
                {isSignedIn && unlimited && (
                  <span className="mode-remaining">♾ Unlimited drawings · progress tracked</span>
                )}
                {isSignedIn && !unlimited && limit !== undefined && remaining !== undefined && (
                  <span className={`mode-remaining${full ? " is-full" : ""}`}>
                    {full ? `All ${limit} drawings used` : `${remaining} of ${limit} drawings left`}
                  </span>
                )}
                {!isSignedIn && guestRemaining !== null && (
                  <span className={`mode-remaining${guestRemaining <= 0 ? " is-full" : ""}`}>
                    {guestRemaining <= 0
                      ? "Free trial finished — sign up to keep drawing"
                      : `Free trial: ${guestRemaining} of 3 drawings left`}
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
