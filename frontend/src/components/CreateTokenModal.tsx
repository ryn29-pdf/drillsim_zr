import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { CampusRecord } from "../services/api";

interface CreateTokenModalProps {
  open: boolean;
  campuses: CampusRecord[];
  onCreate: (campusId: string, allowedIp: string) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for creating a campus access token with one allowed IP. */
export function CreateTokenModal({
  open,
  campuses,
  onCreate,
  onClose,
}: CreateTokenModalProps) {
  const [campusId, setCampusId] = useState("");
  const [allowedIp, setAllowedIp] = useState("127.0.0.1");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const campusSelectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!open) return;

    setCampusId((current) => {
      if (campuses.some((campus) => campus.id === current)) {
        return current;
      }
      return campuses[0]?.id ?? "";
    });
    setErrorMsg("");
    setIsSubmitting(false);

    const timer = window.requestAnimationFrame(() => {
      campusSelectRef.current?.focus();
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
  }, [open, campuses, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedIp = allowedIp.trim();

    if (!campusId) {
      setErrorMsg("Select a campus first. Create one in the Campuses menu if none exist.");
      campusSelectRef.current?.focus();
      return;
    }
    if (!trimmedIp) {
      setErrorMsg("Please enter the allowed IP address for quick access.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onCreate(campusId, trimmedIp);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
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
        className="modal-dialog campus-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-token-title"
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
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
              </svg>
            </span>
            <h2 id="create-token-title" className="modal-title">
              New Campus Access Token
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
            <label htmlFor="new-token-campus" className="field-label">
              Campus
            </label>
            <select
              ref={campusSelectRef}
              id="new-token-campus"
              className="dash-select"
              value={campusId}
              onChange={(event) => setCampusId(event.target.value)}
            >
              {campuses.length === 0 ? (
                <option value="">No campus available</option>
              ) : (
                campuses.map((campus) => (
                  <option key={campus.id} value={campus.id}>
                    {campus.name}
                    {campus.code ? ` (${campus.code})` : " (set campus code first)"}
                  </option>
                ))
              )}
            </select>
            <p className="field-helper">
              Maximum 10 tokens per campus. Token code is generated from the campus code, for
              example DS-ITS-STD01.
            </p>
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
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-create-token-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Creating token..." : "Create Token"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
