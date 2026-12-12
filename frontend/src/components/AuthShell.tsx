import type { ReactNode } from "react";
import { ShowcaseCarousel } from "./ShowcaseCarousel";

interface AuthShellProps {
  activeView: "login" | "student-token";
  loginPanel: ReactNode;
  studentPanel: ReactNode;
}

/** Persistent split-card shell shared across Login and Student Access views. */
export function AuthShell({ activeView, loginPanel, studentPanel }: AuthShellProps) {
  const headingId = activeView === "login" ? "login-heading" : "student-token-heading";

  return (
    <main className="page-shell">
      <section className="login-card" aria-labelledby={headingId}>
        <div className="spotlight-panel">
          <ShowcaseCarousel />

          <div className="spotlight-copy">
            <p className="hero-title">DrillSim-ZR v.1.0</p>
            <p className="hero-subtitle">
              Maximize your students&apos; potential with DrillSim-ZR v.1.0, which provides
              hands-on experience within a realistic rig floor environment for managing well
              control situations. Let’s work together to redefine well control training and
              build competence for a better, safer educational experience.
            </p>
          </div>
        </div>

        <div className="form-panel">
          <div
            id="auth-views-track"
            className="auth-views-track"
            style={{
              transform: activeView === "student-token" ? "translateX(-100%)" : "translateX(0%)",
            }}
          >
            <div
              id="login-view-pane"
              className="auth-view-pane"
              aria-hidden={activeView !== "login"}
              inert={activeView !== "login"}
            >
              {loginPanel}
            </div>
            <div
              id="student-view-pane"
              className="auth-view-pane"
              aria-hidden={activeView !== "student-token"}
              inert={activeView !== "student-token"}
            >
              {studentPanel}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
