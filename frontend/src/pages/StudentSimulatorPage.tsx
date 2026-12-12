import { useState } from "react";
import { SimulatorHomeCard } from "../components/SimulatorHomeCard";
import {
  useSimSession,
  type BopValve,
  type TelemetryFrame,
} from "../services/simSocket";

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
  sessionId: string | null;
  studentLabel: string;
  onLogout: () => void;
}

function getModuleOrder(id: StudentModuleId): number {
  return STUDENT_MODULES.findIndex((item) => item.id === id);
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

function renderBopControls(
  t: TelemetryFrame,
  onToggle: (valve: BopValve, nextClosed: boolean) => void
) {
  const items: Array<{
    id: string;
    label: string;
    valve: BopValve;
    isClosed: boolean;
    closedText: string;
    openText: string;
  }> = [
    {
      id: "bop-annular",
      label: "Annular Preventer",
      valve: "annular",
      isClosed: t.annular_closed,
      closedText: "Closed",
      openText: "Open",
    },
    {
      id: "bop-upper-ram",
      label: "Upper Pipe Ram",
      valve: "upper_pipe_ram",
      isClosed: t.upper_ram_closed,
      closedText: "Closed",
      openText: "Open",
    },
    {
      id: "bop-lower-ram",
      label: "Lower Pipe Ram",
      valve: "lower_pipe_ram",
      isClosed: t.lower_ram_closed,
      closedText: "Closed",
      openText: "Open",
    },
    {
      id: "bop-blind-ram",
      label: "Blind / Shear Ram",
      valve: "blind_shear_ram",
      isClosed: t.blind_ram_closed,
      closedText: "Closed",
      openText: "Open",
    },
    {
      id: "bop-kill-valve",
      label: "Kill Line Valve",
      valve: "kill_valve",
      isClosed: !t.kill_valve_open,
      closedText: "Closed",
      openText: "Open",
    },
    {
      id: "bop-choke-valve",
      label: "Choke Line Valve",
      valve: "choke_valve",
      isClosed: !t.choke_valve_open,
      closedText: "Closed",
      openText: "Open",
    },
  ];

  return (
    <div className="sim-bop-grid">
      {items.map((item) => (
        <div key={item.id} className="sim-bop-item">
          <div className="sim-bop-meta">
            <span className="sim-metric-label">{item.label}</span>
            <span
              className={`sim-pill ${item.isClosed ? "sim-pill--closed" : "sim-pill--open"}`}
            >
              {item.isClosed ? item.closedText : item.openText}
            </span>
          </div>
          <button
            type="button"
            id={item.id}
            className={`sim-toggle-btn${item.isClosed ? " is-closed" : ""}`}
            aria-pressed={item.isClosed}
            onClick={() => onToggle(item.valve, !item.isClosed)}
          >
            {item.isClosed ? "Open Valve" : "Close Valve"}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Student simulator workspace with live Rust sim-core WebSocket telemetry and controls. */
export function StudentSimulatorPage({
  sessionId,
  studentLabel,
  onLogout,
}: StudentSimulatorPageProps) {
  const [activeModule, setActiveModule] = useState<StudentModuleId>("dashboard");
  const [transitionDir, setTransitionDir] = useState<"forward" | "backward">("forward");
  const [hookSpeedDraft, setHookSpeedDraft] = useState(0);
  const [rotaryRpmDraft, setRotaryRpmDraft] = useState(0);

  const { telemetry, status, error, sendCommand, reconnect } = useSimSession(sessionId);

  function selectModule(nextId: StudentModuleId) {
    if (nextId === activeModule) return;
    setTransitionDir(getModuleOrder(nextId) >= getModuleOrder(activeModule) ? "forward" : "backward");
    setActiveModule(nextId);
  }

  const currentModule =
    STUDENT_MODULES.find((item) => item.id === activeModule) || STUDENT_MODULES[0];

  const alarmClass =
    telemetry?.alarm_level === "critical"
      ? "sim-alarm--critical"
      : telemetry?.alarm_level === "warning"
        ? "sim-alarm--warning"
        : "sim-alarm--normal";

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

      <main className="sim-main">
        <div
          key={activeModule}
          id="sim-view-stage"
          className={`sim-stage sim-stage--${transitionDir}`}
        >
          {activeModule === "dashboard" ? (
            <SimulatorHomeCard headingId="student-page-heading" />
          ) : (
            <section className="sim-module-card sim-module-card--console" aria-labelledby="student-page-heading">
              <div className="sim-console-head">
                <div className="sim-console-title-row">
                  <div className="sim-module-badge sim-module-badge--sm">
                    <img
                      src={currentModule.icon}
                      alt=""
                      aria-hidden="true"
                      className="sim-module-badge-icon"
                    />
                  </div>
                  <div className="sim-console-headings">
                    <h1 id="student-page-heading" className="sim-module-heading sim-console-h1">
                      {currentModule.label}
                    </h1>
                    <p className="sim-module-subtitle sim-console-sub">
                      {currentModule.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  id="sim-back-dashboard-btn"
                  className="sim-back-btn sim-back-btn--inline"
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
                  <span>Dashboard</span>
                </button>
              </div>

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
                <>
                  <div className={`sim-alarm-banner ${alarmClass}`} role="status">
                    <span>
                      T+{fmt(telemetry.sim_time_sec, 1)}s | {telemetry.alarm_message}
                    </span>
                    <span className="sim-alarm-tag">
                      {telemetry.paused ? "PAUSED" : telemetry.well_shut_in ? "SHUT-IN" : "RUNNING"}
                    </span>
                  </div>

                  {activeModule === "mudpump" && (
                    <div className="sim-console-body">
                      <div className="sim-metrics-grid">
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Total Flow</span>
                          <strong className="sim-metric-val">{fmt(telemetry.total_flow_gpm, 1)} GPM</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Standpipe Pressure</span>
                          <strong className="sim-metric-val">{fmt(telemetry.standpipe_pressure_psi, 0)} psi</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Total Strokes</span>
                          <strong className="sim-metric-val">{telemetry.total_strokes.toLocaleString("en-US")}</strong>
                        </div>
                      </div>

                      <div className="sim-controls-stack">
                        <div className="sim-slider-row">
                          <label htmlFor="mudpump-1-spm" className="sim-slider-label">
                            Mud Pump 1 Speed ({fmt(telemetry.pump1_spm, 0)} SPM)
                          </label>
                          <input
                            id="mudpump-1-spm"
                            type="range"
                            min={0}
                            max={140}
                            step={5}
                            value={telemetry.pump1_spm}
                            className="sim-range"
                            onChange={(e) =>
                              sendCommand({
                                type: "set_mud_pump_spm",
                                payload: { pump: 1, spm: Number(e.target.value) },
                              })
                            }
                          />
                        </div>

                        <div className="sim-slider-row">
                          <label htmlFor="mudpump-2-spm" className="sim-slider-label">
                            Mud Pump 2 Speed ({fmt(telemetry.pump2_spm, 0)} SPM)
                          </label>
                          <input
                            id="mudpump-2-spm"
                            type="range"
                            min={0}
                            max={140}
                            step={5}
                            value={telemetry.pump2_spm}
                            className="sim-range"
                            onChange={(e) =>
                              sendCommand({
                                type: "set_mud_pump_spm",
                                payload: { pump: 2, spm: Number(e.target.value) },
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeModule === "hoisting" && (
                    <div className="sim-console-body">
                      <div className="sim-metrics-grid">
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Bit Depth</span>
                          <strong className="sim-metric-val">{fmt(telemetry.bit_depth_ft, 1)} ft</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Block Position</span>
                          <strong className="sim-metric-val">{fmt(telemetry.block_position_ft, 1)} ft</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Hook Load / WOB</span>
                          <strong className="sim-metric-val">
                            {fmt(telemetry.hook_load_klbs, 1)} / {fmt(telemetry.wob_klbs, 1)} klbs
                          </strong>
                        </div>
                      </div>

                      <div className="sim-controls-stack">
                        <div className="sim-slider-row">
                          <label htmlFor="hoist-speed" className="sim-slider-label">
                            Drawworks Hook Speed ({hookSpeedDraft} ft/min)
                          </label>
                          <input
                            id="hoist-speed"
                            type="range"
                            min={-60}
                            max={60}
                            step={5}
                            value={hookSpeedDraft}
                            className="sim-range"
                            onChange={(e) => {
                              const speed = Number(e.target.value);
                              setHookSpeedDraft(speed);
                              sendCommand({
                                type: "set_hoisting",
                                payload: { hook_speed_ft_min: speed, rotary_rpm: rotaryRpmDraft },
                              });
                            }}
                          />
                        </div>

                        <div className="sim-slider-row">
                          <label htmlFor="hoist-rpm" className="sim-slider-label">
                            Top Drive Rotary ({fmt(telemetry.rotary_rpm, 0)} RPM)
                          </label>
                          <input
                            id="hoist-rpm"
                            type="range"
                            min={0}
                            max={180}
                            step={10}
                            value={rotaryRpmDraft}
                            className="sim-range"
                            onChange={(e) => {
                              const rpm = Number(e.target.value);
                              setRotaryRpmDraft(rpm);
                              sendCommand({
                                type: "set_hoisting",
                                payload: { hook_speed_ft_min: hookSpeedDraft, rotary_rpm: rpm },
                              });
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeModule === "accumulator" && (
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

                  {activeModule === "bop" && (
                    <div className="sim-console-body">
                      {renderBopControls(telemetry, (valve, closed) =>
                        sendCommand({ type: "set_bop_valve", payload: { valve, closed } })
                      )}
                    </div>
                  )}

                  {activeModule === "choke-manifold" && (
                    <div className="sim-console-body">
                      <div className="sim-metrics-grid">
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Choke Opening</span>
                          <strong className="sim-metric-val">{fmt(telemetry.choke_opening_pct, 0)}%</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Casing Pressure</span>
                          <strong className="sim-metric-val">{fmt(telemetry.casing_pressure_psi, 0)} psi</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Drillpipe Pressure</span>
                          <strong className="sim-metric-val">{fmt(telemetry.drillpipe_pressure_psi, 0)} psi</strong>
                        </div>
                      </div>

                      <div className="sim-slider-row">
                        <label htmlFor="manual-choke-pct" className="sim-slider-label">
                          Manual Choke Valve Position ({fmt(telemetry.choke_opening_pct, 0)}% Open)
                        </label>
                        <input
                          id="manual-choke-pct"
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={telemetry.choke_opening_pct}
                          className="sim-range"
                          onChange={(e) =>
                            sendCommand({
                              type: "set_choke_opening",
                              payload: { percent: Number(e.target.value) },
                            })
                          }
                        />
                      </div>
                    </div>
                  )}

                  {activeModule === "super-choke" && (
                    <div className="sim-console-body">
                      <div className="sim-metrics-grid">
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Remote Mode</span>
                          <strong className="sim-metric-val">
                            {telemetry.super_choke_remote ? "Active" : "Standby"}
                          </strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Drillpipe Pressure</span>
                          <strong className="sim-metric-val">{fmt(telemetry.drillpipe_pressure_psi, 0)} psi</strong>
                        </div>
                        <div className="sim-metric-box">
                          <span className="sim-metric-label">Casing Pressure</span>
                          <strong className="sim-metric-val">{fmt(telemetry.casing_pressure_psi, 0)} psi</strong>
                        </div>
                      </div>

                      <div className="sim-controls-stack">
                        <div className="sim-slider-row">
                          <label htmlFor="super-choke-pct" className="sim-slider-label">
                            Remote Choke Lever ({fmt(telemetry.choke_opening_pct, 0)}% Open)
                          </label>
                          <input
                            id="super-choke-pct"
                            type="range"
                            min={0}
                            max={100}
                            step={2}
                            value={telemetry.choke_opening_pct}
                            className="sim-range"
                            onChange={(e) =>
                              sendCommand({
                                type: "set_super_choke_mode",
                                payload: {
                                  remote_active: true,
                                  opening_percent: Number(e.target.value),
                                },
                              })
                            }
                          />
                        </div>

                        <div className="sim-action-row">
                          <button
                            type="button"
                            id="super-choke-toggle"
                            className="dash-btn-secondary"
                            onClick={() =>
                              sendCommand({
                                type: "set_super_choke_mode",
                                payload: {
                                  remote_active: !telemetry.super_choke_remote,
                                  opening_percent: telemetry.choke_opening_pct,
                                },
                              })
                            }
                          >
                            {telemetry.super_choke_remote ? "Disable Remote Control" : "Enable Remote Control"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeModule === "data" && (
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
                            setHookSpeedDraft(0);
                            setRotaryRpmDraft(0);
                            sendCommand({ type: "reset" });
                          }}
                        >
                          Reset Simulation
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
