import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

interface CreateTokenModalProps {
  open: boolean;
  onCreate: (groupLabel: string, maxStudents: number, allowedIp: string) => void;
  onClose: () => void;
}

/** Modal dialog for generating a new student cohort access token. */
export function CreateTokenModal({ open, onCreate, onClose }: CreateTokenModalProps) {
  const [groupLabel, setGroupLabel] = useState("RIG-C3");
  const [maxStudents, setMaxStudents] = useState("25");
  const [allowedIp, setAllowedIp] = useState("127.0.0.1");
  const [errorMsg, setErrorMsg] = useState("");
  const groupInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setErrorMsg("");
    const timer = window.requestAnimationFrame(() => {
      groupInputRef.current?.focus();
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
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedGroup = groupLabel.trim().toUpperCase();
    const parsedLimit = Number.parseInt(maxStudents, 10);
    const trimmedIp = allowedIp.trim();

    if (!trimmedGroup) {
      setErrorMsg("Please enter a rig or cohort label.");
      groupInputRef.current?.focus();
      return;
    }

    if (!Number.isFinite(parsedLimit) || parsedLimit < 1 || parsedLimit > 200) {
      setErrorMsg("Student limit must be between 1 and 200.");
      return;
    }

    if (!trimmedIp) {
      setErrorMsg("Please enter the allowed IP address for quick access.");
      return;
    }

    onCreate(trimmedGroup, parsedLimit, trimmedIp);
  }

  return createPortal(
    <div
      id="create-token-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="create-token-modal"
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-token-title"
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
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
              </svg>
            </span>
            <h2 id="create-token-title" className="modal-title">
              New Student Access Token
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close create token dialog"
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
            <label htmlFor="new-token-group" className="field-label">
              Rig / Cohort Label
            </label>
            <input
              ref={groupInputRef}
              id="new-token-group"
              type="text"
              className="field-input"
              placeholder="e.g. RIG-C3"
              maxLength={16}
              value={groupLabel}
              onChange={(event) => setGroupLabel(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-token-limit" className="field-label">
              Student Capacity
            </label>
            <input
              id="new-token-limit"
              type="number"
              className="field-input"
              min={1}
              max={200}
              value={maxStudents}
              onChange={(event) => setMaxStudents(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="new-token-allowed-ip" className="field-label">
              Allowed IP Address
            </label>
            <input
              id="new-token-allowed-ip"
              type="text"
              className="field-input"
              placeholder="e.g. 192.168.110.25"
              maxLength={45}
              autoComplete="off"
              spellCheck={false}
              value={allowedIp}
              onChange={(event) => setAllowedIp(event.target.value)}
            />
            <p className="field-helper">
              Quick access with this token only works from this IP address.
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
              id="cancel-create-token-btn"
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-create-token-btn"
              className="modal-btn modal-btn-primary"
            >
              Generate Token
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
