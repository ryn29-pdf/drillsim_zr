import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { CampusRecord } from "../services/api";

interface CampusFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initial: CampusRecord | null;
  onSubmit: (name: string, maxInstructors: number) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for creating or editing a campus and its instructor limit. */
export function CampusFormModal({
  open,
  mode,
  initial,
  onSubmit,
  onClose,
}: CampusFormModalProps) {
  const [name, setName] = useState("");
  const [maxInstructors, setMaxInstructors] = useState("5");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setName(initial?.name ?? "");
    setMaxInstructors(initial ? String(initial.maxInstructors) : "5");
    setErrorMsg("");
    setIsSubmitting(false);
    const timer = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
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
  }, [open, initial, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const parsedMax = Number.parseInt(maxInstructors, 10);

    if (!trimmedName) {
      setErrorMsg("Please enter the campus name.");
      nameInputRef.current?.focus();
      return;
    }
    if (trimmedName.length > 120) {
      setErrorMsg("Campus name must be 120 characters or fewer.");
      return;
    }
    if (!Number.isFinite(parsedMax) || parsedMax < 1 || parsedMax > 100) {
      setErrorMsg("Maximum instructors must be between 1 and 100.");
      return;
    }

    if (initial && parsedMax < initial.instructorCount) {
      setErrorMsg(
        `Maximum instructors cannot be lower than the current instructor count (${initial.instructorCount}).`
      );
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onSubmit(trimmedName, parsedMax);
      if (result) {
        setErrorMsg(result);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return createPortal(
    <div
      id="campus-form-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        id="campus-form-modal"
        className="modal-dialog campus-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="campus-form-title"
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
                <path d="M3 21h18" />
                <path d="M5 21V7l7-4 7 4v14" />
                <path d="M9 21v-6h6v6" />
                <path d="M9 10h.01" />
                <path d="M15 10h.01" />
              </svg>
            </span>
            <h2 id="campus-form-title" className="modal-title">
              {mode === "create" ? "New Campus" : "Edit Campus"}
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close campus form dialog"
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
            <label htmlFor="campus-name" className="field-label">
              Campus Name
            </label>
            <input
              ref={nameInputRef}
              id="campus-name"
              type="text"
              className="field-input"
              placeholder="Enter campus name"
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="campus-max-instructors" className="field-label">
              Max Instructors
            </label>
            <input
              id="campus-max-instructors"
              type="number"
              className="field-input"
              min={1}
              max={100}
              value={maxInstructors}
              onChange={(event) => setMaxInstructors(event.target.value)}
            />
            <p className="field-helper">
              Admin cannot add more instructor accounts than this limit for the campus.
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
              id="save-campus-btn"
              className="modal-btn modal-btn-primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting
                ? "Saving..."
                : mode === "create"
                  ? "Create Campus"
                  : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
