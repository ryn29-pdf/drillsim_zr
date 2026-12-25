import { useCallback, useEffect, useState } from "react";
import { EXERCISE_CONFIG_STORAGE_KEY } from "../components/ExerciseConfigPanel";
import { MudPumpTankLineUpConsole } from "../components/mud-pump-tank-line-up/MudPumpTankLineUpConsole";
import { RemoteChokeConsole } from "../components/remote-choke/RemoteChokeConsole";
import { SimulatorHomeCard } from "../components/SimulatorHomeCard";
import {
  VALVE_SPECS as STANDPIPE_VALVE_SPECS,
  type StandpipeAndChokeManifoldsValveId,
  type StandpipeAndChokeManifoldsValveState,
} from "../components/standpipe-and-choke-manifolds/standpipeAndChokeManifoldsConfig";
import { StandpipeAndChokeManifoldsConsole } from "../components/standpipe-and-choke-manifolds/StandpipeAndChokeManifoldsConsole";
import { SurfaceBopControlConsole } from "../components/surface-bop-control/SurfaceBopControlConsole";
import type { SurfaceGraphicsRigMode } from "../components/surface-graphics/surfaceGraphicsConfig";
import { SurfaceGraphicsConsole } from "../components/surface-graphics/SurfaceGraphicsConsole";
import { fetchExerciseConfigApi } from "../services/api";
import { useSimSession } from "../services/simSocket";

type StudentModuleId =
  | "dashboard"
  | "surface-graphics"
  | "standpipe-and-choke-manifolds"
  | "remote-choke"
  | "surface-bop-control"
  | "trip-and-strip-tank"
  | "mud-pump-tank-line-up"
  | "down-hole-graphics"
  | "drilling-and-tripping-data"
  | "chart-recorder"
  | "accumulator";

type PlaceholderModuleId =
  | "trip-and-strip-tank"
  | "down-hole-graphics"
  | "drilling-and-tripping-data";

interface StudentModuleItem {
  id: StudentModuleId;
  label: string;
  icon: string;
  subtitle?: string;
  /** Kept mounted but not shown in the menubar. */
  hiddenFromNav?: boolean;
}

const PLACEHOLDER_MODULE_IDS: readonly PlaceholderModuleId[] = [
  "trip-and-strip-tank",
  "down-hole-graphics",
  "drilling-and-tripping-data",
];

const STUDENT_MODULES: StudentModuleItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "/icons/student/home.png",
  },
  {
    id: "surface-graphics",
    label: "Surface Graphics",
    icon: "/icons/student/surface-graphics.png",
    subtitle: "Surface graphics overview, drawworks, hook load, block position, and tripping controls.",
  },
  {
    id: "standpipe-and-choke-manifolds",
    label: "Standpipe and Choke Manifolds",
    icon: "/icons/student/standpipe-and-choke-manifolds.png",
    subtitle: "Standpipe and choke manifolds with choke line routing and manual choke valves.",
  },
  {
    id: "remote-choke",
    label: "Remote Choke",
    icon: "/icons/student/remote-choke.png",
    subtitle: "Remote choke console with drillpipe pressure, casing pressure, and choke lever.",
  },
  {
    id: "surface-bop-control",
    label: "Surface BOP Control",
    icon: "/icons/student/surface-bop-control.png",
    subtitle: "Surface BOP control with annular preventer, pipe rams, blind/shear rams, and kill/choke valves.",
  },
  {
    id: "trip-and-strip-tank",
    label: "Trip and Strip Tank",
    icon: "/icons/student/trip-and-strip-tank.svg",
    subtitle: "Trip tank and strip tank volumes, fill/dump line up, and pump controls.",
  },
  {
    id: "mud-pump-tank-line-up",
    label: "Mud Pump and Tank Line Up",
    icon: "/icons/student/mud-pump-tank-line-up.png",
    subtitle: "Mud pump stroke rate (SPM), standpipe pressure, tank line up, and circulation system.",
  },
  {
    id: "down-hole-graphics",
    label: "Down Hole Graphics",
    icon: "/icons/student/down-hole-graphics.svg",
    subtitle: "Wellbore schematic with drill string, bit position, casing shoe, and influx tracking.",
  },
  {
    id: "drilling-and-tripping-data",
    label: "Drilling and Tripping Data",
    icon: "/icons/student/drilling-and-tripping-data.svg",
    subtitle: "Drilling parameters and tripping records: depth, stands, displacement, and trip sheet.",
  },
  {
    id: "chart-recorder",
    label: "Chart Recorder",
    icon: "/icons/student/chart-recorder.png",
    subtitle: "Real-time drilling telemetry, pit volume, and well control parameters.",
  },
  {
    id: "accumulator",
    label: "Accumulator",
    icon: "/icons/student/accumulator.png",
    subtitle: "Hydraulic accumulator bottle bank, manifold, and annular pressures.",
    hiddenFromNav: true,
  },
];

const NAV_MODULES = STUDENT_MODULES.filter((mod) => !mod.hiddenFromNav);

interface StudentSimulatorPageProps {
  sessionId: string | null;
  studentLabel: string;
  onLogout: () => void;
}

function getModuleOrder(id: StudentModuleId): number {
  return STUDENT_MODULES.findIndex((item) => item.id === id);
}

function resolveRigMode(kelly?: string): SurfaceGraphicsRigMode {
  return typeof kelly === "string" && kelly.toLowerCase().includes("kelly")
    ? "kelly"
    : "tds";
}

function readStoredRigMode(): SurfaceGraphicsRigMode {
  try {
    const raw =
      window.sessionStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY) ??
      window.localStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY);
    if (!raw) return "tds";
    const parsed = JSON.parse(raw) as { kelly?: string };
    return resolveRigMode(parsed.kelly);
  } catch {
    return "tds";
  }
}

function createInitialManifoldValves(): Record<
  StandpipeAndChokeManifoldsValveId,
  StandpipeAndChokeManifoldsValveState
> {
  const initial = {} as Record<
    StandpipeAndChokeManifoldsValveId,
    StandpipeAndChokeManifoldsValveState
  >;
  for (const spec of STANDPIPE_VALVE_SPECS) {
    initial[spec.id] = spec.initial;
  }
  return initial;
}

function fmt(value: number, digits = 1): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function getConnectionText(status: string): string {
  if (status === "connected") return "Live 10 Hz";
  if (status === "connecting") return "Connecting";
  if (status === "error") return "Error";
  return "Disconnected";
}

/** Student simulator workspace with live Rust sim-core WebSocket telemetry and controls. */
export function StudentSimulatorPage({
  sessionId,
  studentLabel,
  onLogout,
}: StudentSimulatorPageProps) {
  const [activeModule, setActiveModule] = useState<StudentModuleId>("dashboard");
  const [transitionDir, setTransitionDir] = useState<"forward" | "backward">("forward");
  const [rigMode, setRigMode] = useState<SurfaceGraphicsRigMode>(() => readStoredRigMode());
  const [manifoldValves, setManifoldValves] = useState<
    Record<StandpipeAndChokeManifoldsValveId, StandpipeAndChokeManifoldsValveState>
  >(() => createInitialManifoldValves());

  const { telemetry, status, error, sendCommand, reconnect } = useSimSession(sessionId);

  useEffect(() => {
    let cancelled = false;
    fetchExerciseConfigApi<{ kelly?: string }>()
      .then((remote) => {
        if (cancelled || !remote) return;
        setRigMode(resolveRigMode(remote.kelly));
      })
      .catch(() => {
        // Keep stored rig mode if backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectModule = useCallback((nextId: StudentModuleId) => {
    setActiveModule((prev) => {
      if (nextId === prev) return prev;
      setTransitionDir(getModuleOrder(nextId) >= getModuleOrder(prev) ? "forward" : "backward");
      return nextId;
    });
  }, []);

  const handleManifoldValveChange = useCallback(
    (
      id: StandpipeAndChokeManifoldsValveId,
      state: StandpipeAndChokeManifoldsValveState
    ) => {
      setManifoldValves((prev) => (prev[id] === state ? prev : { ...prev, [id]: state }));
    },
    []
  );

  const handleOpenManifolds = useCallback(() => {
    selectModule("standpipe-and-choke-manifolds");
  }, [selectModule]);

  const isConsoleModule =
    activeModule === "surface-graphics" ||
    activeModule === "remote-choke" ||
    activeModule === "surface-bop-control" ||
    activeModule === "standpipe-and-choke-manifolds" ||
    activeModule === "mud-pump-tank-line-up";

  return (
    <div className={`sim-shell${isConsoleModule ? " sim-shell--console" : ""}`}>
      <header className="sim-topbar">
        <div className="sim-nav-rail" role="tablist" aria-label="Simulator modules">
          {NAV_MODULES.map((mod, index) => {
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
            id="student-ws-status"
            className={`sim-conn-badge sim-conn--${status}`}
            aria-label={`Simulator connection: ${getConnectionText(status)}`}
          >
            <span className="sim-status-dot" aria-hidden="true" />
            <span>{getConnectionText(status)}</span>
          </div>

          {status !== "connected" && (
            <button
              type="button"
              id="sim-reconnect-btn"
              className="sim-reconnect-btn"
              onClick={reconnect}
            >
              Reconnect
            </button>
          )}

          <div
            id="student-role-status"
            className="sim-role-badge"
            aria-label={`Account role: ${studentLabel}`}
          >
            <span className="sim-status-dot" aria-hidden="true" />
            <span>{studentLabel}</span>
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

      <main className={`sim-main${isConsoleModule ? " sim-main--console" : ""}`}>
        <div
          id="sim-view-stage"
          className={`sim-stage sim-stage--${transitionDir}${isConsoleModule ? " sim-stage--wide" : ""}`}
        >
          <div
            id="sim-pane-dashboard"
            className="sim-tab-pane"
            hidden={activeModule !== "dashboard"}
          >
            <SimulatorHomeCard headingId="student-page-heading" />
          </div>

          <div
            id="sim-pane-surface-graphics"
            className="sim-tab-pane sim-tab-pane--console"
            hidden={activeModule !== "surface-graphics"}
          >
            <SurfaceGraphicsConsole
              rigMode={rigMode}
              manifoldValves={manifoldValves}
              callbacks={{ onOpenManifolds: handleOpenManifolds }}
            />
          </div>

          <div
            id="sim-pane-standpipe-and-choke-manifolds"
            className="sim-tab-pane sim-tab-pane--console"
            hidden={activeModule !== "standpipe-and-choke-manifolds"}
          >
            <StandpipeAndChokeManifoldsConsole
              callbacks={{ onValveChange: handleManifoldValveChange }}
            />
          </div>

          <div
            id="sim-pane-remote-choke"
            className="sim-tab-pane sim-tab-pane--console"
            hidden={activeModule !== "remote-choke"}
          >
            <RemoteChokeConsole />
          </div>

          <div
            id="sim-pane-surface-bop-control"
            className="sim-tab-pane sim-tab-pane--console"
            hidden={activeModule !== "surface-bop-control"}
          >
            <SurfaceBopControlConsole />
          </div>

          <div
            id="sim-pane-mud-pump-tank-line-up"
            className="sim-tab-pane sim-tab-pane--console"
            hidden={activeModule !== "mud-pump-tank-line-up"}
          >
            <MudPumpTankLineUpConsole />
          </div>

          {PLACEHOLDER_MODULE_IDS.map((placeholderId) => {
            const mod = STUDENT_MODULES.find((item) => item.id === placeholderId);
            if (!mod) return null;
            return (
              <div
                key={placeholderId}
                id={`sim-pane-${placeholderId}`}
                className="sim-tab-pane"
                hidden={activeModule !== placeholderId}
              >
                <section className="sim-module-card" aria-labelledby={`sim-heading-${placeholderId}`}>
                  <span className="sim-module-badge" aria-hidden="true">
                    <img src={mod.icon} alt="" className="sim-module-badge-icon" />
                  </span>
                  <h2 id={`sim-heading-${placeholderId}`} className="sim-module-heading">
                    {mod.label}
                  </h2>
                  <p className="sim-module-subtitle">{mod.subtitle}</p>
                  <span className="sim-module-status">
                    <span className="sim-status-dot" aria-hidden="true" />
                    Segera hadir
                  </span>
                </section>
              </div>
            );
          })}

          <div
            id="sim-pane-chart-recorder"
            className="sim-tab-pane"
            hidden={activeModule !== "chart-recorder"}
          >
            <section className="sim-module-card sim-module-card--console" aria-label="Chart Recorder">
              {error && (
                <div className="sim-alarm-banner sim-alarm--critical" role="alert">
                  <span>{error}</span>
                  <button type="button" className="sim-inline-btn" onClick={reconnect}>
                    Retry
                  </button>
                </div>
              )}

              {!telemetry ? (
                <div className="sim-loading-box" role="status">
                  Connecting to Rust simulator core for session {sessionId || "demo-session"}...
                </div>
              ) : (
                <div className="sim-console-body">
                  <div className="sim-metrics-grid sim-metrics-grid--data">
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Hydrostatic Pressure</span>
                      <strong className="sim-metric-val">{fmt(telemetry.hydrostatic_psi, 0)} psi</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Bottomhole Pressure</span>
                      <strong className="sim-metric-val">{fmt(telemetry.bottomhole_pressure_psi, 0)} psi</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Formation Pressure</span>
                      <strong className="sim-metric-val">{fmt(telemetry.formation_pressure_psi, 0)} psi</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Mud Weight</span>
                      <strong className="sim-metric-val">{fmt(telemetry.mud_weight_ppg, 2)} ppg</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Active Pit Volume</span>
                      <strong className="sim-metric-val">{fmt(telemetry.pit_volume_bbl, 1)} bbl</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Pit Gain</span>
                      <strong className="sim-metric-val">+{fmt(telemetry.pit_gain_bbl, 2)} bbl</strong>
                    </div>
                  </div>

                  <div className="sim-action-row">
                    <button
                      type="button"
                      id="sim-inject-kick-btn"
                      className="dash-btn-primary"
                      onClick={() =>
                        sendCommand({
                          type: "inject_kick",
                          payload: { intensity_psi: 450 },
                        })
                      }
                    >
                      Inject Kick (+450 psi)
                    </button>
                    <button
                      type="button"
                      id="sim-pause-btn"
                      className="dash-btn-secondary"
                      onClick={() =>
                        sendCommand({
                          type: "pause",
                          payload: { paused: !telemetry.paused },
                        })
                      }
                    >
                      {telemetry.paused ? "Resume Simulation" : "Pause Simulation"}
                    </button>
                    <button
                      type="button"
                      id="sim-reset-btn"
                      className="dash-btn-secondary"
                      onClick={() => {
                        sendCommand({ type: "reset" });
                      }}
                    >
                      Reset Simulation
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          <div
            id="sim-pane-accumulator"
            className="sim-tab-pane"
            hidden={activeModule !== "accumulator"}
          >
            <section className="sim-module-card sim-module-card--console" aria-label="Accumulator">
              {error && (
                <div className="sim-alarm-banner sim-alarm--critical" role="alert">
                  <span>{error}</span>
                  <button type="button" className="sim-inline-btn" onClick={reconnect}>
                    Retry
                  </button>
                </div>
              )}

              {!telemetry ? (
                <div className="sim-loading-box" role="status">
                  Connecting to Rust simulator core for session {sessionId || "demo-session"}...
                </div>
              ) : (
                <div className="sim-console-body">
                  <div className="sim-metrics-grid">
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Bottle Bank</span>
                      <strong className="sim-metric-val">{fmt(telemetry.accumulator_psi, 0)} psi</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Manifold Regulated</span>
                      <strong className="sim-metric-val">{fmt(telemetry.manifold_psi, 0)} psi</strong>
                    </div>
                    <div className="sim-metric-box">
                      <span className="sim-metric-label">Annular Regulated</span>
                      <strong className="sim-metric-val">{fmt(telemetry.annular_psi, 0)} psi</strong>
                    </div>
                  </div>

                  <div className="sim-action-row">
                    <button
                      type="button"
                      id="acc-recharge-btn"
                      className="dash-btn-primary"
                      onClick={() => sendCommand({ type: "recharge_accumulator" })}
                    >
                      {telemetry.charging ? "Charging Bank..." : "Recharge Accumulator"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
