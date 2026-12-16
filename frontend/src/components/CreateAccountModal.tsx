import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { UserRole } from "../services/mockAuth";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  instructor: "Instructor",
  student: "Student",
};

interface CreateAccountModalProps {
  open: boolean;
  allowedRoles: UserRole[];
  onCreate: (
    displayName: string,
    username: string,
    password: string,
    role: UserRole
  ) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for creating a username/password account with an allowed role. */
export function CreateAccountModal({
  open,
  allowedRoles,
  onCreate,
  onClose,
}: CreateAccountModalProps) {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    const initialRole: UserRole = allowedRoles.includes("student")
      ? "student"
      : allowedRoles[0] ?? "student";
    setDisplayName("");
    setUsername("");
    setPassword("");
    setRole(initialRole);
    setErrorMsg("");
    setIsSubmitting(false);

    const timer = window.requestAnimationFrame(() => {
      usernameRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, allowedRoles, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim();

    if (cleanUsername.length < 3) {
      setErrorMsg("Username must be at least 3 characters.");
      usernameRef.current?.focus();
      return;
    }
    if (!/^[A-Za-z0-9._-]+$/.test(cleanUsername)) {
      setErrorMsg("Username can only use letters, numbers, dots, underscores, or hyphens.");
      usernameRef.current?.focus();
      return;
    }
    if (cleanDisplayName.length > 120) {
      setErrorMsg("Display name must be 120 characters or fewer.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (!allowedRoles.includes(role)) {
      setErrorMsg("Selected role is not allowed for your account.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onCreate(cleanDisplayName, cleanUsername, password, role);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return createPortal(
    <div
      id="create-account-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="create-account-modal"
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-account-title"
      >
        <div className="modal-head">
          <div className="modal-title-row">
            <span className="modal-icon modal-icon--student" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
            </span>
            <h2 id="create-account-title" className="modal-title">
              New Account
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close create account dialog"
            onClick={onClose}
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="dash-modal-form" noValidate onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="new-account-display-name" className="field-label">
              Display Name
            </label>
            <input
              id="new-account-display-name"
              type="text"
              className="field-input"
              placeholder="Enter display name (optional)"
              maxLength={120}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-account-username" className="field-label">
              Username
            </label>
            <input
              ref={usernameRef}
              id="new-account-username"
              type="text"
              className="field-input"
              placeholder="Enter username"
              autoComplete="off"
              spellCheck={false}
              maxLength={64}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-account-password" className="field-label">
              Password
            </label>
            <input
              id="new-account-password"
              type="password"
              className="field-input"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-account-role" className="field-label">
              Role
            </label>
            <select
              id="new-account-role"
              className="dash-select"
              value={role}
              disabled={allowedRoles.length === 1}
              onChange={(event) => setRole(event.target.value as UserRole)}
            >
              {allowedRoles.map((item) => (
                <option key={item} value={item}>
                  {ROLE_LABELS[item]}
                </option>
              ))}
            </select>
          </div>

          {errorMsg && (
            <p className="dash-modal-error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              id="cancel-create-account-btn"
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-create-account-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Creating account..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
