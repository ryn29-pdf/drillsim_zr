import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { FeedbackModal } from "../components/FeedbackModal";
import { loginInstructorApi, type StoredAuth } from "../services/api";

interface LoginPageProps {
  isActive: boolean;
  onSelectStudent: () => void;
  onLoginSuccess: (auth: StoredAuth) => void;
}

type LoginFeedback =
  | { kind: "none" }
  | { kind: "error"; message: string; focusTarget: "username" | "password" };

/** Interactive DrillSim-ZR v.1.0 Login form (Username/Password + Student entry). */
export function LoginPage({ isActive, onSelectStudent, onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [usernameInvalid, setUsernameInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [feedback, setFeedback] = useState<LoginFeedback>({ kind: "none" });

  const usernameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const studentBtnRef = useRef<HTMLButtonElement>(null);
  const prevActiveRef = useRef(isActive);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = isActive;

    if (!isActive) {
      setUsernameInvalid(false);
      setPasswordInvalid(false);
      setFeedback({ kind: "none" });
      return;
    }

    if (!wasActive) {
      const focusTimer = window.setTimeout(() => {
        studentBtnRef.current?.focus({ preventScroll: true });
      }, 390);
      return () => window.clearTimeout(focusTimer);
    }
  }, [isActive]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const closeModal = useCallback(() => {
    setFeedback((prev) => {
      window.requestAnimationFrame(() => {
        if (prev.kind === "error") {
          if (prev.focusTarget === "password") {
            passwordInputRef.current?.focus();
          } else {
            usernameInputRef.current?.focus();
          }
        }
      });
      return { kind: "none" };
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUsernameInvalid(false);
    setPasswordInvalid(false);

    const trimmedUsername = username.trim();
    const missing: string[] = [];

    if (!trimmedUsername) {
      setUsernameInvalid(true);
      missing.push("Username");
    }
    if (!password) {
      setPasswordInvalid(true);
      missing.push("Password");
    }

    if (missing.length > 0) {
      setFeedback({
        kind: "error",
        message: `Please fill in: ${missing.join(" and ")}.`,
        focusTarget: !trimmedUsername ? "username" : "password",
      });
      return;
    }

    setIsLoading(true);
    try {
      const nextAuth = await loginInstructorApi(trimmedUsername, password);
      onLoginSuccess(nextAuth);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed.";
      setPasswordInvalid(true);
      setFeedback({
        kind: "error",
        message,
        focusTarget: "password",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <div className="form-header">
        {isActive ? (
          <h1 id="login-heading" className="form-title">
            Login
          </h1>
        ) : (
          <h2 id="login-heading" className="form-title">
            Login
          </h2>
        )}
        <p className="form-subtitle">Enter your username and password to continue.</p>
      </div>

      <form id="login-form" className="login-form" noValidate onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="username" className="field-label">
            Username
          </label>
          <div className="input-wrap">
            <input
              ref={usernameInputRef}
              type="text"
              id="username"
              name="username"
              className="field-input"
              placeholder="Enter your username"
              autoComplete="username"
              value={username}
              aria-invalid={usernameInvalid ? "true" : undefined}
              required
              onChange={(event) => {
                const nextValue = event.target.value;
                setUsername(nextValue);
                if (nextValue.trim() !== "") {
                  setUsernameInvalid(false);
                }
              }}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <div className="input-wrap">
            <input
              ref={passwordInputRef}
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              className="field-input field-input--password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              aria-invalid={passwordInvalid ? "true" : undefined}
              required
              onChange={(event) => {
                const nextValue = event.target.value;
                setPassword(nextValue);
                if (nextValue !== "") {
                  setPasswordInvalid(false);
                }
              }}
            />
            <button
              type="button"
              id="toggle-password"
              className="toggle-password-btn"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          id="login-btn"
          className="btn btn-primary"
          disabled={isLoading}
          aria-busy={isLoading}
        >
          {isLoading ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="divider" aria-hidden="true">
        or Quick Access
      </div>

      <div className="student-section">
        <button
          ref={studentBtnRef}
          type="button"
          id="student-btn"
          className="btn btn-secondary"
          disabled={isLoading}
          onClick={onSelectStudent}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
          </svg>
          <span>Student</span>
        </button>
        <p className="student-helper">Quick access for students using an access token.</p>
      </div>

      <FeedbackModal
        open={feedback.kind !== "none"}
        kind="error"
        title="Validation required"
        message={feedback.kind === "error" ? feedback.message : ""}
        primaryLabel="OK"
        primaryId="modal-ok-btn"
        onPrimary={closeModal}
        onClose={closeModal}
      />
    </>
  );
}
