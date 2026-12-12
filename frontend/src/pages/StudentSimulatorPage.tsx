import { useState } from "react";
import { SimulatorHomeCard } from "../components/SimulatorHomeCard";

type StudentModuleId =
  | "dashboard"
  | "hoisting"
  | "mudpump"
  | "accumulator"
  | "data"
  | "bop"
  | "choke-manifold"
  | "super-choke";

interface StudentModuleItem {
  id: StudentModuleId;
  label: string;
  icon: string;
  subtitle?: string;
}

const STUDENT_MODULES: StudentModuleItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "/icons/student/home.png",
  },
  {
    id: "hoisting",
    label: "Hoisting",
    icon: "/icons/student/hoisting.png",
    subtitle: "Drawworks, hook load, block position, and tripping controls.",
  },
  {
    id: "mudpump",
    label: "MudPump",
    icon: "/icons/student/mudpump.png",
    subtitle: "Pump stroke rate (SPM), standpipe pressure, and circulation system.",
  },
  {
    id: "accumulator",
    label: "Accumulator",
    icon: "/icons/student/accumulator.png",
    subtitle: "Hydraulic accumulator bottle bank, manifold, and annular pressures.",
  },
  {
    id: "data",
    label: "Data",
    icon: "/icons/student/data.png",
    subtitle: "Real-time drilling telemetry, pit volume, and well control parameters.",
  },
  {
    id: "bop",
    label: "BOP",
    icon: "/icons/student/bop.png",
    subtitle: "Annular preventer, pipe rams, blind/shear rams, and kill/choke valves.",
  },
  {
    id: "choke-manifold",
    label: "ChokeManifold",
    icon: "/icons/student/choke-manifold.png",
    subtitle: "Choke line routing, manual choke valves, and standpipe manifold layout.",
  },
  {
    id: "super-choke",
    label: "SuperChoke",
    icon: "/icons/student/super-choke.png",
    subtitle: "Remote choke console with drillpipe pressure, casing pressure, and choke lever.",
  },
];

interface StudentSimulatorPageProps {
  onLogout: () => void;
}

function getModuleOrder(id: StudentModuleId): number {
  return STUDENT_MODULES.findIndex((item) => item.id === id);
}

/** Student simulator workspace with top icon toolbar and module views. */
export function StudentSimulatorPage({ onLogout }: StudentSimulatorPageProps) {
  const [activeModule, setActiveModule] = useState<StudentModuleId>("dashboard");
  const [transitionDir, setTransitionDir] = useState<"forward" | "backward">("forward");

  function selectModule(nextId: StudentModuleId) {
    if (nextId === activeModule) return;
    setTransitionDir(getModuleOrder(nextId) >= getModuleOrder(activeModule) ? "forward" : "backward");
    setActiveModule(nextId);
  }

  const currentModule =
    STUDENT_MODULES.find((item) => item.id === activeModule) || STUDENT_MODULES[0];

  return (
    <div className="sim-shell">
      <header className="sim-topbar">
        <div className="sim-nav-rail" role="tablist" aria-label="Simulator modules">
          {STUDENT_MODULES.map((mod, index) => {
            const isSelected = mod.id === activeModule;
            return (
              <div key={mod.id} className="sim-nav-slot">
                {index === 1 && <span className="sim-nav-divider" aria-hidden="true" />}
                <button
                  type="button"
                  id={`sim-tab-${mod.id}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={mod.label}
                  title={mod.label}
                  className={`sim-nav-btn${isSelected ? " is-active" : ""}`}
                  onClick={() => selectModule(mod.id)}
                >
                  <img
                    src={mod.icon}
                    alt=""
                    aria-hidden="true"
                    className="sim-nav-icon"
                  />
                  <span className="sim-nav-tooltip" aria-hidden="true">
                    {mod.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="sim-topbar-right">
          <div
            id="student-role-status"
            className="sim-role-badge"
            aria-label="Account role: Student"
          >
            <span className="sim-status-dot" aria-hidden="true" />
            <span>Student</span>
          </div>

          <button
            type="button"
            id="student-logout-btn"
            className="sim-logout-btn"
            onClick={onLogout}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="sim-main">
        <div
          key={activeModule}
          id="sim-view-stage"
          className={`sim-stage sim-stage--${transitionDir}`}
        >
          {activeModule === "dashboard" ? (
            <SimulatorHomeCard headingId="student-page-heading" />
          ) : (
            <section className="sim-module-card" aria-labelledby="student-page-heading">
              <div className="sim-module-badge">
                <img
                  src={currentModule.icon}
                  alt=""
                  aria-hidden="true"
                  className="sim-module-badge-icon"
                />
              </div>

              <div className="sim-module-status">
                <span className="sim-status-dot" aria-hidden="true" />
                <span>Ready for Interactive Controls</span>
              </div>

              <h1 id="student-page-heading" className="sim-module-heading">
                {currentModule.label}
              </h1>
              <p className="sim-module-subtitle">{currentModule.subtitle}</p>

              <button
                type="button"
                id="sim-back-dashboard-btn"
                className="sim-back-btn"
                onClick={() => selectModule("dashboard")}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span>Back to Dashboard</span>
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
