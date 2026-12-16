import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { StudentTokenRecord } from "../services/mockAuth";

interface EditTokenIpModalProps {
  open: boolean;
  token: StudentTokenRecord | null;
  onUpdate: (tokenId: string, allowedIp: string) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for changing the single IP address allowed to use a token. */
export function EditTokenIpModal({ open, token, onUpdate, onClose }: EditTokenIpModalProps) {
  const [allowedIp, setAllowedIp] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const ipInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !token) return;

    setAllowedIp(token.allowedIp);
    setErrorMsg("");
    setIsSubmitting(false);
    const timer = window.requestAnimationFrame(() => {
      ipInputRef.current?.focus();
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
  }, [open, token, onClose]);

  if (!open || !token) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedIp = allowedIp.trim();
    if (!trimmedIp) {
      setErrorMsg("Please enter the allowed IP address.");
      ipInputRef.current?.focus();
      return;
    }
    if (!token) return;

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onUpdate(token.id, trimmedIp);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return createPortal(
    <div
      id="edit-token-ip-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="edit-token-ip-modal"
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-token-ip-title"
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
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </span>
            <div>
              <h2 id="edit-token-ip-title" className="modal-title">
                Edit Allowed IP
              </h2>
              <p className="dash-panel-sub">
                {token.groupLabel} ({token.code})
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close edit allowed IP dialog"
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
            <label htmlFor="edit-token-allowed-ip" className="field-label">
              Allowed IP Address
            </label>
            <input
              ref={ipInputRef}
              id="edit-token-allowed-ip"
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
              Only this IP address can use the token for quick access.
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
              id="cancel-edit-token-ip-btn"
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-edit-token-ip-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save IP"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
