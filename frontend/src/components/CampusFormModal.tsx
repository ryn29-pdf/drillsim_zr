import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { getCampusLogoUrl, type CampusRecord } from "../services/api";

export interface CampusFormValues {
  name: string;
  code: string;
  maxInstructors: number;
  address: string;
  phone: string;
  logoDataUrl: string | null;
  removeLogo: boolean;
}

interface CampusFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initial: CampusRecord | null;
  onSubmit: (values: CampusFormValues) => Promise<string | null>;
  onClose: () => void;
}

/** Modal dialog for creating or editing campus details, contact info, and logo. */
export function CampusFormModal({
  open,
  mode,
  initial,
  onSubmit,
  onClose,
}: CampusFormModalProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [maxInstructors, setMaxInstructors] = useState("10");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setName(initial?.name ?? "");
    setCode(initial?.code ?? "");
    setMaxInstructors(initial ? String(initial.maxInstructors) : "10");
    setAddress(initial?.address ?? "");
    setPhone(initial?.phone ?? "");
    setLogoDataUrl(null);
    setLogoPreview(
      initial?.hasLogo ? `${getCampusLogoUrl(initial.id)}?t=${Date.now()}` : ""
    );
    setRemoveLogo(false);
    setErrorMsg("");
    setIsSubmitting(false);
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }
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

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg("Logo must be PNG, JPEG, WEBP, or GIF.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Logo file must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
        setLogoPreview(reader.result);
        setRemoveLogo(false);
        setErrorMsg("");
      }
    };
    reader.onerror = () => {
      setErrorMsg("Could not read the selected logo file.");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveLogo() {
    setLogoDataUrl(null);
    setLogoPreview("");
    setRemoveLogo(true);
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const cleanCode = code.trim().toUpperCase();
    const parsedMax = Number.parseInt(maxInstructors, 10);
    const trimmedAddress = address.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setErrorMsg("Please enter the campus name.");
      nameInputRef.current?.focus();
      return;
    }
    if (trimmedName.length > 120) {
      setErrorMsg("Campus name must be 120 characters or fewer.");
      return;
    }
    if (!/^[A-Z]{2,4}$/.test(cleanCode)) {
      setErrorMsg("Campus code must be 2-4 letters, for example ITS.");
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
    if (trimmedAddress.length > 255) {
      setErrorMsg("Address must be 255 characters or fewer.");
      return;
    }
    if (trimmedPhone.length > 32) {
      setErrorMsg("Phone number must be 32 characters or fewer.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const result = await onSubmit({
        name: trimmedName,
        code: cleanCode,
        maxInstructors: parsedMax,
        address: trimmedAddress,
        phone: trimmedPhone,
        logoDataUrl,
        removeLogo,
      });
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
            <label htmlFor="campus-code" className="field-label">
              Campus Code
            </label>
            <input
              id="campus-code"
              type="text"
              className="field-input"
              placeholder="e.g. ITS"
              maxLength={4}
              autoComplete="off"
              spellCheck={false}
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
            />
            <p className="field-helper">
              2-4 letters used for token codes, for example ITS becomes DS-ITS-STD01.
            </p>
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

          <div className="field-group">
            <label htmlFor="campus-address" className="field-label">
              Address
            </label>
            <input
              id="campus-address"
              type="text"
              className="field-input"
              placeholder="Enter campus address"
              maxLength={255}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="campus-phone" className="field-label">
              Phone Number
            </label>
            <input
              id="campus-phone"
              type="tel"
              className="field-input"
              placeholder="Enter campus phone number"
              maxLength={32}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="campus-logo" className="field-label">
              Campus Logo
            </label>
            <div className="campus-logo-field">
              {logoPreview && (
                <img
                  src={logoPreview}
                  alt="Campus logo preview"
                  width={64}
                  height={64}
                  className="campus-logo-preview"
                />
              )}
              <input
                ref={logoInputRef}
                id="campus-logo"
                type="file"
                className="field-input"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleLogoChange}
              />
              {(logoPreview || (initial?.hasLogo && !removeLogo)) && (
                <button
                  type="button"
                  className="dash-btn-ghost"
                  onClick={handleRemoveLogo}
                >
                  Remove logo
                </button>
              )}
            </div>
            <p className="field-helper">PNG, JPEG, WEBP, or GIF, maximum 2 MB.</p>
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
