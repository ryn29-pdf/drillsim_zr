import { getCampusLogoUrl, type CampusRecord } from "../services/api";

interface CampusProfileCardProps {
  campus: CampusRecord | null;
  isLoading: boolean;
  errorMsg: string;
  onRetry: () => void;
}

/** Campus identity banner shown to instructors on their dashboard home. */
export function CampusProfileCard({
  campus,
  isLoading,
  errorMsg,
  onRetry,
}: CampusProfileCardProps) {
  if (isLoading) {
    return (
      <section className="campus-profile-card" aria-label="Campus Profile">
        <p className="dash-panel-sub">Loading campus profile...</p>
      </section>
    );
  }

  if (errorMsg || !campus) {
    return (
      <section className="campus-profile-card" aria-label="Campus Profile">
        <div className="campus-profile-info">
          <p className="campus-profile-kicker">Campus Profile</p>
          <p className="dash-modal-error" role="alert">
            {errorMsg || "Campus profile is unavailable."}
          </p>
          <div className="dash-settings-actions">
            <button type="button" className="dash-btn-secondary" onClick={onRetry}>
              Try again
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="campus-profile-card" aria-label="Campus Profile">
      <div className="campus-profile-logo-box">
        {campus.hasLogo ? (
          <img
            src={getCampusLogoUrl(campus.id)}
            alt={`${campus.name} logo`}
            width={76}
            height={76}
            className="campus-profile-logo"
          />
        ) : (
          <svg
            width="38"
            height="38"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 21h18" />
            <path d="M5 21V7l7-4 7 4v14" />
            <path d="M9 21v-6h6v6" />
            <path d="M9 10h.01" />
            <path d="M15 10h.01" />
          </svg>
        )}
      </div>

      <div className="campus-profile-info">
        <p className="campus-profile-kicker">Campus Profile</p>
        <h1 className="campus-profile-name">{campus.name}</h1>
        <div className="campus-profile-contact">
          <p className="campus-profile-line">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{campus.address ?? "Address not set"}</span>
          </p>
          <p className="campus-profile-line">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>{campus.phone ?? "Phone number not set"}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
