import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { CampusInstructorRecord } from "../services/api";

interface AddInstructorModalProps {
  open: boolean;
  campusName: string;
  unassigned: CampusInstructorRecord[];
  onAddNew: (
    displayName: string,
    username: string,
    password: string
  ) => Promise<string | null>;
  onAssign: (userId: string) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for adding a new instructor account or assigning an existing one. */
export function AddInstructorModal({
  open,
  campusName,
  unassigned,
  onAddNew,
  onAssign,
  onClose,
}: AddInstructorModalProps) {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setDisplayName("");
    setUsername("");
    setPassword("");
    setErrorMsg("");
    setIsSubmitting(false);
    setIsAssigning(false);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setSelectedUserId((current) =>
      unassigned.some((item) => item.id === current) ? current : unassigned[0]?.id ?? ""
    );
  }, [open, unassigned]);

  useEffect(() => {
    if (!open) return;
    const timer = window.requestAnimationFrame(() => {
      usernameRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(timer);
  }, [open]);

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

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onAddNew(cleanDisplayName, cleanUsername, password);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAssign() {
    if (!selectedUserId) {
      setErrorMsg("Select an existing instructor account to assign.");
      return;
    }
    setErrorMsg("");
    setIsAssigning(true);
    try {
      const result = await onAssign(selectedUserId);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsAssigning(false);
    }
  }

  return createPortal(
    <div
      id="add-instructor-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="add-instructor-modal"
        className="modal-dialog campus-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-instructor-title"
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
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
            </span>
            <div>
              <h2 id="add-instructor-title" className="modal-title">
                Add Instructor
              </h2>
              <p className="dash-panel-sub">{campusName}</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close add instructor dialog"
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
            <label htmlFor="new-instructor-display-name" className="field-label">
              Display Name
            </label>
            <input
              id="new-instructor-display-name"
              type="text"
              className="field-input"
              placeholder="Enter display name (optional)"
              maxLength={120}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-instructor-username" className="field-label">
              Username
            </label>
            <input
              ref={usernameRef}
              id="new-instructor-username"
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
            <label htmlFor="new-instructor-password" className="field-label">
              Password
            </label>
            <input
              id="new-instructor-password"
              type="password"
              className="field-input"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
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
              disabled={isSubmitting || isAssigning}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="create-instructor-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting || isAssigning}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Creating instructor..." : "Create Instructor"}
            </button>
          </div>
        </form>

        <div className="campus-modal-divider" aria-hidden="true" />

        <div className="dash-modal-form">
          <p className="dash-panel-sub">
            Or assign an existing instructor account that is not in a campus yet.
          </p>
          {unassigned.length === 0 ? (
            <p className="field-helper">All instructor accounts are already assigned to a campus.</p>
          ) : (
            <>
              <div className="field-group">
                <label htmlFor="assign-existing-instructor" className="field-label">
                  Existing Instructor
                </label>
                <select
                  id="assign-existing-instructor"
                  className="dash-select"
                  value={selectedUserId}
                  onChange={(event) => setSelectedUserId(event.target.value)}
                  disabled={isSubmitting || isAssigning}
                >
                  {unassigned.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.username} ({item.displayName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  id="assign-existing-instructor-btn"
                  className="modal-btn modal-btn-ghost"
                  onClick={handleAssign}
                  disabled={isSubmitting || isAssigning}
                  aria-busy={isAssigning}
                >
                  {isAssigning ? "Assigning..." : "Assign to Campus"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
