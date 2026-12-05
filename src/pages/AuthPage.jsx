import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function AuthPage({ mode = "login" }) {
  const navigate = useNavigate();
  const isSignup = mode === "signup";
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (isSignup && formData.get("password") !== formData.get("confirmPassword")) {
      setError("Those passwords don’t match. Please try again.");
      return;
    }
    navigate("/");
  };

  return (
    <main className="auth-page">
      <Link to="/" className="brand auth-brand" aria-label="FruitSketch home">
        <span className="brand-mark" aria-hidden="true">f</span>
        <span className="brand-name">fruit<span>sketch</span></span>
      </Link>
      <section className="auth-card">
        <div className="auth-icon" aria-hidden="true">{isSignup ? "✦" : "✎"}</div>
        <p className="eyebrow">{isSignup ? "JOIN THE CREATIVE CLUB" : "WELCOME BACK"}</p>
        <h1>{isSignup ? "Create your account" : "Sign in to FruitSketch"}</h1>
        <p className="auth-description">
          {isSignup ? "Save your spot and make something wonderful." : "Your next great idea is just a sketch away."}
        </p>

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
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-primary auth-submit">
            {isSignup ? "Create account" : "Sign in"} <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to FruitSketch?"}{" "}
          <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </p>
        <p className="demo-notice">Demo flow only — connect an authentication service to enable real accounts.</p>
      </section>
      <Link to="/" className="auth-back">← Back to drawing</Link>
    </main>
  );
}
