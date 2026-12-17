import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Wallet, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, signup, user, loading: authLoading } = useAuth();

  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (mode === "signup" && password.length < 6) {
      setError("Please use a password with at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const data = await signup(fullName, email.trim(), password);
        if (data.session) {
          setSuccess("Your account has been created successfully.");
        } else {
          setSuccess(
            "Registration received. Please check your email and confirm your address before signing in."
          );
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        }
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err.message || (mode === "signup"
        ? "Registration failed. Please try again."
        : "Login failed. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === "signup";

  return (
    <div className="login-page">
      <div className="login-decoration">
        <div className="login-brand">
          <div className="brand-icon"><Wallet size={25} /></div>
          <span>Expense and Budget Tracker</span>
        </div>

        <div className="login-hero">
          <span className="eyebrow">SMART MONEY MANAGEMENT</span>
          <h1>Take control of your money.</h1>
          <p>
            Track your spending, manage your budgets, and make better
            financial decisions every month.
          </p>
          <div className="login-feature-card">
            <div className="feature-icon">↗</div>
            <div>
              <strong>Know where your money goes</strong>
              <p>Monitor expenses and stay within your budget.</p>
            </div>
          </div>
        </div>

        <div className="login-bottom-note">
          Expense &amp; Budget Tracker · 2026
        </div>
      </div>

      <div className="login-form-side">
        <div className="login-form-container">
          <div className="mobile-login-brand">
            <div className="brand-icon"><Wallet size={24} /></div>
            <span>Expense Tracker</span>
          </div>

          <span className="eyebrow">
            {isSignup ? "GET STARTED" : "WELCOME BACK"}
          </span>
          <h2>{isSignup ? "Create your account" : "Sign in to your account"}</h2>
          <p className="login-subtitle">
            {isSignup
              ? "Enter your details to start managing your finances."
              : "Enter your account details to continue."}
          </p>

          {error && <div className="auth-message error" role="alert">{error}</div>}
          {success && <div className="auth-message success" role="status">{success}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            {isSignup && (
              <>
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
              </>
            )}

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder={isSignup ? "Create a password" : "Enter your password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={isSignup ? 6 : undefined}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {isSignup && (
              <>
                <label htmlFor="confirmPassword">Confirm password</label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password again"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </>
            )}

            <button className="login-submit" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <LoaderCircle className="spin" size={18} />
                  {isSignup ? "Creating account..." : "Signing in..."}
                </>
              ) : (
                isSignup ? "Create account" : "Sign in"
              )}
            </button>
          </form>

          <div className="auth-mode-switch">
            {isSignup ? "Already have an account? " : "Don't have an account? "}
            <button type="button" onClick={() => switchMode(isSignup ? "login" : "signup")}>
              {isSignup ? "Sign in" : "Create an account"}
            </button>
          </div>

          <div className="login-security">
            <span>🔒</span>
            Your account is protected by secure authentication.
          </div>
        </div>
      </div>
    </div>
  );
}
