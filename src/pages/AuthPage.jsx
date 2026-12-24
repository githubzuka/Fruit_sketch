import { useState } from "react";
import { Link } from "react-router-dom";
import { signUp, logIn } from "../data/api";
import Logo from "../components/Logo";
import MathCaptcha from "../components/MathCaptcha";
import BackHomeLink from "../components/BackHomeLink";

const ROLES = [
  { id: "user", label: "Artist", emoji: "🎨", hint: "I want to draw & contribute" },
  { id: "parent", label: "Parent", emoji: "👨‍👩‍👧", hint: "I want to follow my kid" },
];

export default function AuthPage({ mode = "login", onAuthSuccess }) {
  const isSignup = mode === "signup";
  const [role, setRole] = useState("user");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [captchaOk, setCaptchaOk] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const childEmail = String(formData.get("childEmail") || "").trim().toLowerCase();

    if (!captchaOk) {
      setError("Please solve the human check before continuing.");
      return;
    }

    if (isSignup && role === "parent" && !childEmail) {
      setError("Please add your child's email address.");
      return;
    }

    if (isSignup && formData.get("password") !== formData.get("confirmPassword")) {
      setError("Those passwords don't match. Please try again.");
      return;
    }

    setBusy(true);
    try {
      const user = isSignup
        ? await signUp({ name, email, password, role, childEmail: role === "parent" ? childEmail : "" })
        : await logIn({ email, password });
      if (onAuthSuccess) onAuthSuccess(user);
    } catch (err) {
      setError(err.message);
      setCaptchaOk(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <Link to="/" className="brand auth-brand" aria-label="FruitSketch home">
        <Logo />
        <span className="brand-name">Fruit<span>Sketch</span></span>
      </Link>
      <section className="auth-card">
        <div className="auth-icon" aria-hidden="true">{isSignup ? "🎉" : "👋"}</div>
        <p className="eyebrow">{isSignup ? "JOIN THE CREATIVE CLUB" : "WELCOME BACK"}</p>
        <h1>{isSignup ? "Create your account" : "Sign in to FruitSketch"}</h1>
        <p className="auth-description">
          {isSignup ? "Save your spot and make something wonderful." : "Your next great idea is just a sketch away."}
        </p>

        {isSignup ? (
          <div className="role-picker" role="radiogroup" aria-label="Account type">
            {ROLES.map((item) => (
              <button
                type="button"
                key={item.id}
                role="radio"
                aria-checked={role === item.id}
                className={`role-option ${role === item.id ? "is-selected" : ""}`}
                onClick={() => setRole(item.id)}
              >
                <span className="role-emoji" aria-hidden="true">{item.emoji}</span>
                <span className="role-copy">
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </span>
              </button>
            ))}
          </div>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <label className="form-field">
              <span>Your name</span>
              <input name="name" type="text" autoComplete="name" placeholder="How should we call you?" required />
            </label>
          )}
          <label className="form-field">
            <span>Email address</span>
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          {isSignup && role === "parent" && (
            <label className="form-field">
              <span>Child's email address</span>
              <input
                name="childEmail"
                type="email"
                autoComplete="off"
                placeholder="yourchild@example.com"
                required
              />
            </label>
          )}
          <label className="form-field">
            <span>Password</span>
            <input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} placeholder="At least 8 characters" required />
          </label>
          {isSignup && (
            <label className="form-field">
              <span>Confirm password</span>
              <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Type your password again" required />
            </label>
          )}

          <MathCaptcha verified={captchaOk} onVerify={setCaptchaOk} onChange={setCaptchaOk} />

          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-primary auth-submit" disabled={busy}>
            {busy ? "Please wait…" : isSignup ? (role === "parent" ? "Create parent account 👨‍👩‍👧" : "Create account 🎨") : "Sign in"} <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to FruitSketch?"}{" "}
          <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </p>
        <p className="demo-notice">
          One account per email — duplicates are blocked automatically. Passwords are hashed, never saved as plain text.
        </p>
      </section>
      <BackHomeLink />
    </main>
  );
}
