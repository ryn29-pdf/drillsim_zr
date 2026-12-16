import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { FeedbackModal } from "../components/FeedbackModal";
import { loginStudentTokenApi, type StoredAuth } from "../services/api";

interface StudentTokenPageProps {
  isActive: boolean;
  onBackToLogin: () => void;
  onTokenSuccess: (auth: StoredAuth) => void;
}

type TokenFeedback =
  | { kind: "none" }
  | { kind: "error"; message: string };

/** Student quick-access view where students enter a developer-issued access token. */
export function StudentTokenPage({
  isActive,
  onBackToLogin,
  onTokenSuccess,
}: StudentTokenPageProps) {
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(false);
  const [feedback, setFeedback] = useState<TokenFeedback>({ kind: "none" });

  const tokenInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      setTokenInvalid(false);
      setFeedback({ kind: "none" });
      return;
    }

    const focusTimer = window.setTimeout(() => {
      tokenInputRef.current?.focus({ preventScroll: true });
    }, 390);
    return () => window.clearTimeout(focusTimer);
  }, [isActive]);

  const closeModal = useCallback(() => {
    setFeedback((prev) => {
      window.requestAnimationFrame(() => {
        if (prev.kind === "error") {
          tokenInputRef.current?.focus();
        }
      });
      return { kind: "none" };
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTokenInvalid(false);

    const trimmedToken = token.trim();
    if (!trimmedToken) {
      setTokenInvalid(true);
      setFeedback({
        kind: "error",
        message: "Please enter the access token provided by your developer.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const nextAuth = await loginStudentTokenApi(trimmedToken);
      onTokenSuccess(nextAuth);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to verify access token.";
      setTokenInvalid(true);
      setFeedback({
        kind: "error",
        message,
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        id="back-to-login-page-btn"
        className="back-link-btn"
        disabled={isLoading}
        onClick={onBackToLogin}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
        <span>Back to Login</span>
      </button>

      <div className="form-header">
        {isActive ? (
          <h1 id="student-token-heading" className="form-title">
            Student Access
          </h1>
        ) : (
          <h2 id="student-token-heading" className="form-title">
            Student Access
          </h2>
        )}
        <p className="form-subtitle">
          Enter the access token provided by your instructor. Quick access only works from the IP address registered with the token.
        </p>
      </div>

      <form id="student-token-form" className="login-form" noValidate onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="student-token" className="field-label">
            Access Token
          </label>
          <div className="input-wrap">
            <input
              ref={tokenInputRef}
              type="text"
              id="student-token"
              name="token"
              className="field-input field-input--token"
              placeholder="Enter access token"
              autoComplete="off"
              spellCheck={false}
              value={token}
              aria-invalid={tokenInvalid ? "true" : undefined}
              aria-describedby="token-helper"
              required
              onChange={(event) => {
                const nextValue = event.target.value;
                setToken(nextValue);
                if (nextValue.trim() !== "") {
                  setTokenInvalid(false);
                }
              }}
            />
          </div>
          <p id="token-helper" className="field-helper">
            Tokens are issued by your instructor and are locked to one registered IP address.
          </p>
        </div>

        <button
          type="submit"
          id="verify-token-btn"
          className="btn btn-primary"
          disabled={isLoading}
          aria-busy={isLoading}
        >
          {isLoading ? "Verifying token..." : "Continue"}
        </button>
      </form>

      <FeedbackModal
        open={feedback.kind !== "none"}
        kind="error"
        title="Token required"
        message={feedback.kind === "error" ? feedback.message : ""}
        primaryLabel="OK"
        primaryId="modal-ok-btn"
        onPrimary={closeModal}
        onClose={closeModal}
      />
    </>
  );
}
