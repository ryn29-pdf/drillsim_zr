import { useEffect, useState } from "react";
import { FeedbackModal } from "./FeedbackModal";
import {
  RigSelectionView,
  type LineUnitOption,
  type RigSelectionFields,
  type RigTypeOption,
} from "./RigSelectionView";
import { fetchExerciseConfigApi, saveExerciseConfigApi } from "../services/api";

export type ExerciseSectionId =
  | "rig"
  | "wellbore"
  | "tubulars"
  | "formation"
  | "fluid"
  | "equipment";

export interface ExerciseConfigData extends RigSelectionFields {
  rigClass: string;
  bopRatingPsi: string;
  derrickCapacityKlbs: string;
  tvdFt: string;
  mdFt: string;
  casingShoeFt: string;
  openHoleIn: string;
  drillPipeOdIn: string;
  hwdpLengthFt: string;
  drillCollarOdIn: string;
  bhaLengthFt: string;
  porePressurePpg: string;
  fractureGradientPpg: string;
  influxType: "Gas Kick" | "Oil Influx" | "Saltwater";
  kickIntensityPsi: string;
  mudWeightPpg: string;
  plasticViscosityCp: string;
  yieldPoint: string;
  activePitBbl: string;
  pump1OutputBbl: string;
  pump2OutputBbl: string;
  chokeLineFrictionPsi: string;
  accumulatorPsi: string;
}

export const EXERCISE_CONFIG_STORAGE_KEY = "drillsim_zr_exercise_config_v2";

const DEFAULT_RIG_SELECTION: RigSelectionFields = {
  rigType: "",
  kelly: "-",
  drillingBop: "Fitted",
  drillStringCompensator: "Not Available",
  cementingEquipment: "Not Fitted",
  chokeKillLineId: "3.00",
  chokeKillLineUnit: "in",
  chokeLineFrictionFactor: "1.00",
  killLineFrictionFactor: "",
  flowNippleId: "13.62",
  flowNippleUnit: "in",
  airGapFt: "30.00",
  flowlineToGroundFt: "25.00",
};

const DEFAULT_EXERCISE_CONFIG: ExerciseConfigData = {
  ...DEFAULT_RIG_SELECTION,
  rigClass: "PDSI #08.1 / H40D-M",
  bopRatingPsi: "10,000 psi",
  derrickCapacityKlbs: "750 klbs",
  tvdFt: "10200",
  mdFt: "10450",
  casingShoeFt: "7800",
  openHoleIn: "8.5",
  drillPipeOdIn: "5.0",
  hwdpLengthFt: "900",
  drillCollarOdIn: "6.5",
  bhaLengthFt: "620",
  porePressurePpg: "11.2",
  fractureGradientPpg: "14.8",
  influxType: "Gas Kick",
  kickIntensityPsi: "350",
  mudWeightPpg: "11.6",
  plasticViscosityCp: "18",
  yieldPoint: "14",
  activePitBbl: "650",
  pump1OutputBbl: "0.119",
  pump2OutputBbl: "0.119",
  chokeLineFrictionPsi: "180",
  accumulatorPsi: "3000",
};

interface ExerciseSectionMeta {
  id: ExerciseSectionId;
  step: string;
  title: string;
  subtitle: string;
}

const EXERCISE_SECTIONS: ExerciseSectionMeta[] = [
  {
    id: "rig",
    step: "01",
    title: "Rig Selection",
    subtitle: "Choose the rig type and specification.",
  },
  {
    id: "wellbore",
    step: "02",
    title: "Wellbore Geometry",
    subtitle: "Define well profile (MD, TVD, Inclination, etc).",
  },
  {
    id: "tubulars",
    step: "03",
    title: "Tubulars",
    subtitle: "Configure tubulars (DP, HWDP, BHA, etc).",
  },
  {
    id: "formation",
    step: "04",
    title: "Formation Data",
    subtitle: "Set formation layers and pressure data.",
  },
  {
    id: "fluid",
    step: "05",
    title: "Fluid / Mud System",
    subtitle: "Configure mud properties and system.",
  },
  {
    id: "equipment",
    step: "06",
    title: "Rig Equipment",
    subtitle: "Set up rig equipment and operating limits.",
  },
];

function normalizeRigType(val: unknown): RigTypeOption | "" {
  if (val === "Land Rig or Platform") return "Land Rig or Platform";
  if (val === "Semi-Submersible") return "Semi-Submersible";
  if (val === "Platform Workover" || val === "Jack-Up Rig" || val === "Offshore Jack-Up") {
    return "Platform Workover";
  }
  if (val === "Land Workover") return "Land Workover";
  return "";
}

function normalizeUnit(val: unknown): LineUnitOption {
  return val === "mm" ? "mm" : "in";
}

function loadExerciseConfig(): ExerciseConfigData {
  try {
    const raw =
      window.sessionStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY) ??
      window.localStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_EXERCISE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ExerciseConfigData>;
    return {
      ...DEFAULT_EXERCISE_CONFIG,
      ...parsed,
      rigType: normalizeRigType(parsed.rigType),
      chokeKillLineUnit: normalizeUnit(parsed.chokeKillLineUnit),
      flowNippleUnit: normalizeUnit(parsed.flowNippleUnit),
    };
  } catch {
    return DEFAULT_EXERCISE_CONFIG;
  }
}

function saveExerciseConfig(config: ExerciseConfigData): void {
  const serialized = JSON.stringify(config);
  try {
    window.sessionStorage.setItem(EXERCISE_CONFIG_STORAGE_KEY, serialized);
  } catch {
    // Ignore sessionStorage write failures
  }
  try {
    window.localStorage.setItem(EXERCISE_CONFIG_STORAGE_KEY, serialized);
  } catch {
    // Ignore localStorage write failures
  }
}

function formatNumberDisplay(val: string): string {
  const num = Number(val);
  if (!Number.isFinite(num) || val.trim() === "") return val || "0";
  return num.toLocaleString("en-US");
}

function getSectionOrder(id: ExerciseSectionId): number {
  return EXERCISE_SECTIONS.findIndex((sec) => sec.id === id);
}

function renderSectionIcon(id: ExerciseSectionId) {
  switch (id) {
    case "rig":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="20" y="6" width="8" height="4" rx="1" />
          <path d="M21 10L14 38" />
          <path d="M27 10L34 38" />
          <path d="M18.5 19h11" />
          <path d="M16.5 29h15" />
          <path d="M19 19l10 10" />
          <path d="M29 19L19 29" />
          <line x1="24" y1="10" x2="24" y2="38" />
          <path d="M11 38h26v4H11z" fill="currentColor" fillOpacity="0.32" />
        </svg>
      );
    case "wellbore":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M13 11h6v17a5 5 0 0 0 10 0V11h6v17a11 11 0 0 1-22 0V11z" />
          <line x1="16" y1="17" x2="16" y2="27" strokeOpacity="0.65" />
          <line x1="32" y1="17" x2="32" y2="27" strokeOpacity="0.65" />
        </svg>
      );
    case "tubulars":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="24" cy="17" r="6" />
          <circle cx="24" cy="17" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="17" cy="29" r="6" />
          <circle cx="17" cy="29" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="31" cy="29" r="6" />
          <circle cx="31" cy="29" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case "formation":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="11" y="10" width="26" height="28" rx="3" fill="currentColor" fillOpacity="0.16" />
          <path d="M11 18c4-2 8 2 13 0s9 2 13 0" />
          <path d="M11 26c4 2 9-2 13 0s8-2 13 0" />
          <path d="M11 33c5-1.5 9 1.5 13 0s8-1.5 13 0" />
        </svg>
      );
    case "fluid":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="19" y1="9" x2="29" y2="9" />
          <path d="M21 9v8.5L12.5 34.5A3 3 0 0 0 15.2 39h17.6a3 3 0 0 0 2.7-4.5L27 17.5V9" />
          <path d="M16 30h16" />
          <path d="M15.2 39h17.6a3 3 0 0 0 2.7-4.5L32 30H16l-3.5 4.5A3 3 0 0 0 15.2 39z" fill="currentColor" fillOpacity="0.25" stroke="none" />
        </svg>
      );
    case "equipment":
      return (
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="24" cy="24" r="5" />
          <path d="M21.4 9h5.2l1 4.1a11 11 0 0 1 2.9 1.2l3.6-2.2 3.7 3.7-2.2 3.6a11 11 0 0 1 1.2 2.9l4.1 1v5.2l-4.1 1a11 11 0 0 1-1.2 2.9l2.2 3.6-3.7 3.7-3.6-2.2a11 11 0 0 1-2.9 1.2l-1 4.1h-5.2l-1-4.1a11 11 0 0 1-2.9-1.2l-3.6 2.2-3.7-3.7 2.2-3.6a11 11 0 0 1-1.2-2.9l-4.1-1v-5.2l4.1-1a11 11 0 0 1 1.2-2.9l-2.2-3.6 3.7-3.7 3.6 2.2a11 11 0 0 1 2.9-1.2L21.4 9z" />
        </svg>
      );
  }
}

interface ExerciseConfigPanelProps {
  onExit?: () => void;
}

/** Exercise Configuration Menu workspace with 6 engineering modules. */
export function ExerciseConfigPanel(_props: ExerciseConfigPanelProps) {
  const [config, setConfig] = useState<ExerciseConfigData>(() => loadExerciseConfig());
  const [activeSection, setActiveSection] = useState<ExerciseSectionId | null>(null);
  const [sectionDir, setSectionDir] = useState<"forward" | "backward">("forward");
  const [isSaving, setIsSaving] = useState(false);
  const [modalState, setModalState] = useState<{
    kind: "error" | "success";
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchExerciseConfigApi<Partial<ExerciseConfigData>>()
      .then((remote) => {
        if (cancelled || !remote) return;
        const merged: ExerciseConfigData = {
          ...DEFAULT_EXERCISE_CONFIG,
          ...remote,
          rigType: normalizeRigType(remote.rigType),
          chokeKillLineUnit: normalizeUnit(remote.chokeKillLineUnit),
          flowNippleUnit: normalizeUnit(remote.flowNippleUnit),
        };
        setConfig(merged);
        saveExerciseConfig(merged);
      })
      .catch(() => {
        // Keep cached configuration if backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField<K extends keyof ExerciseConfigData>(
    key: K,
    value: ExerciseConfigData[K]
  ) {
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      saveExerciseConfig(next);
      return next;
    });
  }

  function updateRigField<K extends keyof RigSelectionFields>(
    key: K,
    value: RigSelectionFields[K]
  ) {
    setConfig((prev) => {
      const next: ExerciseConfigData = { ...prev, [key]: value };
      saveExerciseConfig(next);
      return next;
    });
  }

  function handleOpenSection(sectionId: ExerciseSectionId) {
    if (activeSection === null) {
      setSectionDir("forward");
    } else if (activeSection !== sectionId) {
      setSectionDir(
        getSectionOrder(sectionId) >= getSectionOrder(activeSection) ? "forward" : "backward"
      );
    }
    setActiveSection(sectionId);
  }

  function handleBackToMenu() {
    setSectionDir("backward");
    setActiveSection(null);
  }

  function handleStepSection(delta: -1 | 1) {
    if (!activeSection) return;
    const idx = getSectionOrder(activeSection);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= EXERCISE_SECTIONS.length) return;
    setSectionDir(delta > 0 ? "forward" : "backward");
    setActiveSection(EXERCISE_SECTIONS[nextIdx].id);
  }

  function handleResetRigSelection() {
    setConfig((prev) => {
      const next = { ...prev, ...DEFAULT_RIG_SELECTION };
      saveExerciseConfig(next);
      return next;
    });
  }

  async function handleSaveConfig() {
    saveExerciseConfig(config);
    setIsSaving(true);
    try {
      await saveExerciseConfigApi(config);
      setModalState({
        kind: "success",
        title: "Exercise Configuration Saved",
        message: `Saved to MariaDB for ${config.rigType || "No Rig Selected"} (${formatNumberDisplay(config.tvdFt)} ft TVD, ${config.mudWeightPpg} ppg mud weight). Ready for student simulation sessions.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save configuration.";
      setModalState({
        kind: "error",
        title: "Save Failed",
        message,
      });
    } finally {
      setIsSaving(false);
    }
  }

  const currentSectionMeta =
    EXERCISE_SECTIONS.find((sec) => sec.id === activeSection) || EXERCISE_SECTIONS[0];
  const currentSectionIndex = activeSection ? getSectionOrder(activeSection) : -1;

  return (
    <div className="excfg-root">
      {activeSection === null ? (
        <div
          key="excfg-launchpad"
          id="excfg-menu-launchpad"
          className="excfg-stage excfg-stage--backward excfg-menu-wrap"
        >
          <div className="dash-overview-head">
            <div>
              <h1 id="excfg-heading" className="dash-page-title">
                Exercise Configuration Menu
              </h1>
              <p className="dash-page-subtitle">
                Configure all parameters for your drilling exercise simulation.
              </p>
            </div>
          </div>

          <section
            className="excfg-tile-grid"
            aria-label="Exercise Configuration Menu"
          >
            {EXERCISE_SECTIONS.map((section) => (
              <button
                key={section.id}
                type="button"
                id={`excfg-card-${section.id}`}
                className="excfg-tile"
                onClick={() => handleOpenSection(section.id)}
              >
                <span className="excfg-tile-icon">{renderSectionIcon(section.id)}</span>
                <span className="excfg-tile-divider" aria-hidden="true" />
                <span className="excfg-tile-copy">
                  <span className="excfg-tile-title">{section.title}</span>
                  <span className="excfg-tile-desc">{section.subtitle}</span>
                </span>
                <svg
                  className="excfg-tile-chevron"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            ))}
          </section>

          <div className="excfg-bottom-bar">
            <div id="excfg-freeze-banner" className="excfg-notice-banner" role="status">
              <span className="excfg-notice-badge" aria-hidden="true">
                i
              </span>
              <span>
                The simulator <strong>MUST</strong> be in{" "}
                <strong className="excfg-notice-highlight is-underlined">FREEZE</strong> to continue.
              </span>
            </div>
          </div>
        </div>
      ) : activeSection === "rig" ? (
        <div
          key="rig"
          id="excfg-editor-stage"
          className={`excfg-stage excfg-stage--${sectionDir}`}
        >
          <RigSelectionView
            config={config}
            onUpdateField={updateRigField}
            onResetRig={handleResetRigSelection}
            onSave={handleSaveConfig}
            onBackToMenu={handleBackToMenu}
          />
        </div>
      ) : (
        <section className="dash-panel" aria-label={currentSectionMeta.title}>
          <div className="excfg-editor-topbar">
            <button
              type="button"
              id="excfg-back-menu-btn"
              className="dash-btn-secondary"
              onClick={handleBackToMenu}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Back to Menu</span>
            </button>

            <div className="excfg-stepper" role="tablist" aria-label="Configuration modules">
              {EXERCISE_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  id={`excfg-step-${sec.id}`}
                  role="tab"
                  aria-selected={sec.id === activeSection}
                  className={`excfg-step-tab${sec.id === activeSection ? " is-active" : ""}`}
                  onClick={() => handleOpenSection(sec.id)}
                >
                  <span>{sec.step}</span>
                  <span>{sec.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            key={activeSection}
            id="excfg-editor-stage"
            className={`excfg-stage excfg-stage--${sectionDir}`}
          >
            <div className="excfg-editor-head">
              <span className="excfg-card-icon">{renderSectionIcon(currentSectionMeta.id)}</span>
              <div>
                <h2 id="excfg-editor-title" className="dash-panel-title">
                  {currentSectionMeta.title}
                </h2>
                <p className="dash-panel-sub">{currentSectionMeta.subtitle}</p>
              </div>
            </div>

            {activeSection === "wellbore" && (
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-wellbore-tvd" className="field-label">
                    True Vertical Depth (TVD ft)
                  </label>
                  <input
                    id="excfg-wellbore-tvd"
                    type="number"
                    className="field-input"
                    value={config.tvdFt}
                    onChange={(event) => updateField("tvdFt", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-wellbore-md" className="field-label">
                    Measured Depth (MD ft)
                  </label>
                  <input
                    id="excfg-wellbore-md"
                    type="number"
                    className="field-input"
                    value={config.mdFt}
                    onChange={(event) => updateField("mdFt", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-wellbore-shoe" className="field-label">
                    Casing Shoe Depth (ft)
                  </label>
                  <input
                    id="excfg-wellbore-shoe"
                    type="number"
                    className="field-input"
                    value={config.casingShoeFt}
                    onChange={(event) => updateField("casingShoeFt", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-wellbore-hole" className="field-label">
                    Open-Hole Diameter (in)
                  </label>
                  <input
                    id="excfg-wellbore-hole"
                    type="text"
                    className="field-input"
                    value={config.openHoleIn}
                    onChange={(event) => updateField("openHoleIn", event.target.value)}
                  />
                </div>
              </div>
            )}

            {activeSection === "tubulars" && (
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-tubulars-dp" className="field-label">
                    Drill Pipe OD (in)
                  </label>
                  <input
                    id="excfg-tubulars-dp"
                    type="text"
                    className="field-input"
                    value={config.drillPipeOdIn}
                    onChange={(event) => updateField("drillPipeOdIn", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-tubulars-hwdp" className="field-label">
                    HWDP Length (ft)
                  </label>
                  <input
                    id="excfg-tubulars-hwdp"
                    type="number"
                    className="field-input"
                    value={config.hwdpLengthFt}
                    onChange={(event) => updateField("hwdpLengthFt", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-tubulars-dc" className="field-label">
                    Drill Collar OD (in)
                  </label>
                  <input
                    id="excfg-tubulars-dc"
                    type="text"
                    className="field-input"
                    value={config.drillCollarOdIn}
                    onChange={(event) => updateField("drillCollarOdIn", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-tubulars-bha" className="field-label">
                    Total BHA Length (ft)
                  </label>
                  <input
                    id="excfg-tubulars-bha"
                    type="number"
                    className="field-input"
                    value={config.bhaLengthFt}
                    onChange={(event) => updateField("bhaLengthFt", event.target.value)}
                  />
                </div>
              </div>
            )}

            {activeSection === "formation" && (
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-form-pore" className="field-label">
                    Formation Pore Pressure (ppg)
                  </label>
                  <input
                    id="excfg-form-pore"
                    type="text"
                    className="field-input"
                    value={config.porePressurePpg}
                    onChange={(event) => updateField("porePressurePpg", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-form-frac" className="field-label">
                    Shoe Fracture Gradient (ppg)
                  </label>
                  <input
                    id="excfg-form-frac"
                    type="text"
                    className="field-input"
                    value={config.fractureGradientPpg}
                    onChange={(event) => updateField("fractureGradientPpg", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-form-influx" className="field-label">
                    Simulated Influx Type
                  </label>
                  <select
                    id="excfg-form-influx"
                    className="dash-select"
                    value={config.influxType}
                    onChange={(event) =>
                      updateField(
                        "influxType",
                        event.target.value as ExerciseConfigData["influxType"]
                      )
                    }
                  >
                    <option value="Gas Kick">Gas Kick</option>
                    <option value="Oil Influx">Oil Influx</option>
                    <option value="Saltwater">Saltwater</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-form-kick" className="field-label">
                    Underbalance / Kick Intensity (psi)
                  </label>
                  <input
                    id="excfg-form-kick"
                    type="number"
                    className="field-input"
                    value={config.kickIntensityPsi}
                    onChange={(event) => updateField("kickIntensityPsi", event.target.value)}
                  />
                </div>
              </div>
            )}

            {activeSection === "fluid" && (
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-fluid-mw" className="field-label">
                    Initial Mud Weight (ppg)
                  </label>
                  <input
                    id="excfg-fluid-mw"
                    type="text"
                    className="field-input"
                    value={config.mudWeightPpg}
                    onChange={(event) => updateField("mudWeightPpg", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-fluid-pv" className="field-label">
                    Plastic Viscosity (cP)
                  </label>
                  <input
                    id="excfg-fluid-pv"
                    type="number"
                    className="field-input"
                    value={config.plasticViscosityCp}
                    onChange={(event) => updateField("plasticViscosityCp", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-fluid-yp" className="field-label">
                    Yield Point (lb/100ft2)
                  </label>
                  <input
                    id="excfg-fluid-yp"
                    type="number"
                    className="field-input"
                    value={config.yieldPoint}
                    onChange={(event) => updateField("yieldPoint", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-fluid-pit" className="field-label">
                    Active Surface Pit Volume (bbl)
                  </label>
                  <input
                    id="excfg-fluid-pit"
                    type="number"
                    className="field-input"
                    value={config.activePitBbl}
                    onChange={(event) => updateField("activePitBbl", event.target.value)}
                  />
                </div>
              </div>
            )}

            {activeSection === "equipment" && (
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-eq-pump1" className="field-label">
                    Pump 1 Output (bbl/stk)
                  </label>
                  <input
                    id="excfg-eq-pump1"
                    type="text"
                    className="field-input"
                    value={config.pump1OutputBbl}
                    onChange={(event) => updateField("pump1OutputBbl", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-eq-pump2" className="field-label">
                    Pump 2 Output (bbl/stk)
                  </label>
                  <input
                    id="excfg-eq-pump2"
                    type="text"
                    className="field-input"
                    value={config.pump2OutputBbl}
                    onChange={(event) => updateField("pump2OutputBbl", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-eq-choke" className="field-label">
                    Choke Line Friction Loss (psi)
                  </label>
                  <input
                    id="excfg-eq-choke"
                    type="number"
                    className="field-input"
                    value={config.chokeLineFrictionPsi}
                    onChange={(event) => updateField("chokeLineFrictionPsi", event.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="excfg-eq-acc" className="field-label">
                    Accumulator Precharge Pressure (psi)
                  </label>
                  <input
                    id="excfg-eq-acc"
                    type="number"
                    className="field-input"
                    value={config.accumulatorPsi}
                    onChange={(event) => updateField("accumulatorPsi", event.target.value)}
                  />
                </div>
              </div>
            )}

                <div className="excfg-editor-footer">
                  <div className="excfg-editor-nav">
                    <button
                      type="button"
                      id="excfg-prev-btn"
                      className="dash-btn-secondary"
                      disabled={currentSectionIndex <= 0}
                      onClick={() => handleStepSection(-1)}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      id="excfg-next-btn"
                      className="dash-btn-secondary"
                      disabled={currentSectionIndex >= EXERCISE_SECTIONS.length - 1}
                      onClick={() => handleStepSection(1)}
                    >
                      Next
                    </button>
                  </div>

              <button
                type="button"
                id="excfg-save-section-btn"
                className="dash-btn-primary"
                disabled={isSaving}
                onClick={handleSaveConfig}
              >
                {isSaving ? "Saving..." : "Save Configuration"}
              </button>
            </div>
          </div>
        </section>
      )}

      <FeedbackModal
        open={modalState !== null}
        kind={modalState?.kind || "success"}
        title={modalState?.title || ""}
        message={modalState?.message || ""}
        primaryLabel="OK"
        primaryId="excfg-modal-ok-btn"
        onPrimary={() => setModalState(null)}
        onClose={() => setModalState(null)}
      />
    </div>
  );
}
