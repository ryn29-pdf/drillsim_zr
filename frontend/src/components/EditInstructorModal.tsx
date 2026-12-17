import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { CampusInstructorRecord } from "../services/api";

interface EditInstructorModalProps {
  open: boolean;
  campusName: string;
  instructor: CampusInstructorRecord | null;
  onUpdate: (
    displayName: string,
    username: string,
    password: string
  ) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for editing an instructor account inside a campus. */
export function EditInstructorModal({
  open,
  campusName,
  instructor,
  onUpdate,
  onClose,
}: EditInstructorModalProps) {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !instructor) return;

    setDisplayName(instructor.displayName);
    setUsername(instructor.username);
    setPassword("");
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
  }, [open, instructor, onClose]);

  if (!open || !instructor) return null;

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
    if (password.length > 0 && password.length < 8) {
      setErrorMsg("New password must be at least 8 characters.");
      return;
    }
    if (password.length > 128) {
      setErrorMsg("New password must be 128 characters or fewer.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onUpdate(cleanDisplayName, cleanUsername, password);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return createPortal(
    <div
      id="edit-instructor-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="edit-instructor-modal"
        className="modal-dialog campus-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-instructor-title"
      >
        <div className="modal-header">
          <div className="modal-heading-group">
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
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M17 11h6" />
                <path d="M20 8v6" />
              </svg>
            </span>
            <div>
              <h2 id="edit-instructor-title" className="modal-title">
                Edit Instructor
              </h2>
              <p className="dash-panel-sub">{campusName}</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close edit instructor dialog"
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
            <label htmlFor="edit-instructor-display-name" className="field-label">
              Display Name
            </label>
            <input
              id="edit-instructor-display-name"
              type="text"
              className="field-input"
              placeholder="Enter display name"
              maxLength={120}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="edit-instructor-username" className="field-label">
              Username
            </label>
            <input
              ref={usernameRef}
              id="edit-instructor-username"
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
            <label htmlFor="edit-instructor-password" className="field-label">
              New Password
            </label>
            <input
              id="edit-instructor-password"
              type="password"
              className="field-input"
              placeholder="Leave blank to keep current password"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="field-helper">
              Only fill this field if you want to reset the instructor password.
            </p>
          </div>

          {errorMsg && (
            <p className="dash-modal-error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="save-instructor-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
