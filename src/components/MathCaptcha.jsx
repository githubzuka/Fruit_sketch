import { useMemo, useState } from "react";

// Simple, accessible human check: a small arithmetic question the user must
// solve before submitting. No third-party script, so it loads instantly.
function makeChallenge() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 9);
  const op = Math.random() < 0.5 ? "+" : "×";
  const answer = op === "+" ? a + b : a * b;
  return { a, b, op, answer };
}

export default function MathCaptcha({ onVerify, verified = false, onChange }) {
  const [challenge, setChallenge] = useState(makeChallenge);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const label = useMemo(() => `${challenge.a} ${challenge.op} ${challenge.b}`, [challenge]);

  const check = () => {
    const num = Number(value);
    if (!Number.isFinite(num) || !value.trim()) {
      setError("Please answer the question.");
      onVerify?.(false);
      return false;
    }
    if (num !== challenge.answer) {
      setError("That's not quite right — try again.");
      onVerify?.(false);
      refresh();
      return false;
    }
    setError("");
    onVerify?.(true);
    return true;
  };

  const refresh = () => {
    setChallenge(makeChallenge());
    setValue("");
    onChange?.(false);
  };

  return (
    <div className={`captcha-box${verified ? " is-verified" : ""}`} aria-label="Human check">
      <div className="captcha-row">
        <span className="captcha-question" aria-hidden="true">
          {label} = ?
        </span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Answer: ${label}`}
          placeholder="Answer"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
            onChange?.(false);
          }}
          onBlur={check}
          className="captcha-input"
        />
        <button type="button" className="captcha-refresh" onClick={refresh} aria-label="Get a new question">
          ↻
        </button>
      </div>
      {verified ? (
        <p className="captcha-status is-ok" role="status">✓ Thanks — you're human!</p>
      ) : error ? (
        <p className="captcha-status is-error" role="alert">{error}</p>
      ) : (
        <p className="captcha-hint">Solve the sum to prove you're human.</p>
      )}
    </div>
  );
}
