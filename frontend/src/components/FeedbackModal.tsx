import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export interface FeedbackModalProps {
  open: boolean;
  kind: "error" | "success";
  title: string;
  message: string;
  primaryLabel: string;
  primaryId: string;
  secondaryLabel?: string;
  secondaryId?: string;
  onPrimary: () => void;
  onClose: () => void;
}

/** Accessible pop-up modal dialog for validation errors and preview feedback. */
export function FeedbackModal({
  open,
  kind,
  title,
  message,
  primaryLabel,
  primaryId,
  secondaryLabel,
  secondaryId,
  onPrimary,
  onClose,
}: FeedbackModalProps) {
  const primaryBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    primaryBtnRef.current?.focus();

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      id="modal-backdrop"
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="feedback-modal"
        className={`modal-dialog modal-dialog--${kind}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby="modal-desc"
      >
        <div className="modal-header">
          <div className="modal-heading-group">
            {kind === "error" ? (
              <svg
                className="modal-icon modal-icon--error"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            ) : (
              <svg
                className="modal-icon modal-icon--success"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            )}

            <h2 id="modal-title" className="modal-title">
              {title}
            </h2>
          </div>

          <button
            type="button"
            id="modal-close-btn"
            className="modal-close-btn"
            aria-label="Close dialog"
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

        <p id="modal-desc" className="modal-desc">
          {message}
        </p>

        <div className="modal-actions">
          <button
            ref={primaryBtnRef}
            type="button"
            id={primaryId}
            className="modal-btn modal-btn-primary"
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>

          {secondaryLabel && (
            <button
              type="button"
              id={secondaryId}
              className="modal-btn modal-btn-ghost"
              onClick={onClose}
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
