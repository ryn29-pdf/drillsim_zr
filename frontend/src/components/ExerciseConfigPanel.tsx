import { useEffect, useMemo, useRef, useState } from "react";
import { FeedbackModal } from "./FeedbackModal";
import { RigSelectionView, type RigSelectionFields } from "./RigSelectionView";
import { fetchExerciseConfigApi, saveExerciseConfigApi } from "../services/api";
import {
  BUILT_IN_PRESETS,
  DEFAULT_EXERCISE_CONFIG,
  DEFAULT_RIG_SELECTION,
  normalizeExerciseConfig,
  syncLegacyFields,
  type ExerciseConfigData,
  type ExerciseSectionId,
  type ExerciseSnapshotRecord,
  type UnitSystemOption,
} from "./exercise-config/exerciseConfigTypes";
import {
  computeExerciseMetrics,
  validateExerciseConfig,
} from "./exercise-config/exerciseConfigMath";
import { ExerciseSectionEditors } from "./exercise-config/ExerciseSectionEditors";
import { PreRecordedDataModal } from "./exercise-config/PreRecordedDataModal";

export type { ExerciseSectionId, ExerciseConfigData };
export const EXERCISE_CONFIG_STORAGE_KEY = "drillsim_zr_exercise_config_v2";
const SNAPSHOTS_STORAGE_KEY = "drillsim_zr_exercise_snapshots_v1";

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
    subtitle: "Rig type, Kelly/Top Drive, subsea depths, and traveling weight.",
  },
  {
    id: "wellbore",
    step: "02",
    title: "Wellbore Geometry",
    subtitle: "Straight / directional profile, casing, liner, and perforations.",
  },
  {
    id: "tubulars",
    step: "03",
    title: "Tubulars & BHA",
    subtitle: "Drillstring, tubing/casing mode, float valve, and bit nozzles.",
  },
  {
    id: "formation",
    step: "04",
    title: "Formation, Kick & Failures",
    subtitle: "10-layer geology, shoe LOT, kick scenario, failures, and rules.",
  },
  {
    id: "fluid",
    step: "05",
    title: "Fluid / Mud System",
    subtitle: "Active/reserve tanks, rheology, solids, SCV, and surface lines.",
  },
  {
    id: "equipment",
    step: "06",
    title: "Rig Equipment & Safety",
    subtitle: "Mud pumps, BOP & accumulator sizing, hoisting, and initial line-up.",
  },
];

function loadExerciseConfig(): ExerciseConfigData {
  try {
    const raw =
      window.sessionStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY) ??
      window.localStorage.getItem(EXERCISE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_EXERCISE_CONFIG;
    return normalizeExerciseConfig(JSON.parse(raw) as Partial<ExerciseConfigData>);
  } catch {
    return DEFAULT_EXERCISE_CONFIG;
  }
}

function saveExerciseConfigLocal(config: ExerciseConfigData): void {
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

function loadSnapshots(): ExerciseSnapshotRecord[] {
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExerciseSnapshotRecord[]) : [];
  } catch {
    return [];
  }
}

function saveSnapshots(items: ExerciseSnapshotRecord[]): void {
  try {
    window.localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage write failures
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

/** Combined DrillSIM-20 + DS3 Exercise Configuration Menu with 6 engineering modules. */
export function ExerciseConfigPanel(_props: ExerciseConfigPanelProps) {
  const [config, setConfig] = useState<ExerciseConfigData>(() => loadExerciseConfig());
  const [snapshots, setSnapshots] = useState<ExerciseSnapshotRecord[]>(() => loadSnapshots());
  const [activeSection, setActiveSection] = useState<ExerciseSectionId | null>(null);
  const [sectionDir, setSectionDir] = useState<"forward" | "backward">("forward");
  const [isSaving, setIsSaving] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalState, setModalState] = useState<{
    kind: "error" | "success";
    title: string;
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchExerciseConfigApi<Partial<ExerciseConfigData>>()
      .then((remote) => {
        if (cancelled || !remote) return;
        const merged = normalizeExerciseConfig(remote);
        setConfig(merged);
        saveExerciseConfigLocal(merged);
      })
      .catch(() => {
        // Keep cached configuration if backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = useMemo(() => computeExerciseMetrics(config), [config]);
  const validation = useMemo(() => validateExerciseConfig(config), [config]);

  function applyConfigUpdate(updater: (prev: ExerciseConfigData) => ExerciseConfigData) {
    setConfig((prev) => {
      const updated = syncLegacyFields(updater(prev));
      saveExerciseConfigLocal(updated);
      return updated;
    });
  }

  function updateRigField<K extends keyof RigSelectionFields>(
    key: K,
    value: RigSelectionFields[K]
  ) {
    applyConfigUpdate((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "rigType" && value === "Semi-Submersible") {
        next.equipment = {
          ...next.equipment,
          pumps: {
            ...next.equipment.pumps,
            mp3: { ...next.equipment.pumps.mp3, enabled: true },
          },
        };
      }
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
    applyConfigUpdate((prev) => ({ ...prev, ...DEFAULT_RIG_SELECTION }));
  }

  function handleLoadPresetOrSnapshot(id: string) {
    const builtIn = BUILT_IN_PRESETS.find((p) => p.id === id);
    if (builtIn) {
      const cloned = normalizeExerciseConfig(builtIn.config);
      cloned.status = "draft";
      cloned.submittedAt = null;
      setConfig(cloned);
      saveExerciseConfigLocal(cloned);
      return;
    }
    const snap = snapshots.find((s) => s.id === id);
    if (snap) {
      const cloned = normalizeExerciseConfig(snap.config);
      setConfig(cloned);
      saveExerciseConfigLocal(cloned);
    }
  }

  function handleSaveSnapshot() {
    const snap: ExerciseSnapshotRecord = {
      id: `snap-${Date.now()}`,
      name: config.exerciseName.trim() || "Untitled Exercise",
      savedAt: new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      config: syncLegacyFields(config),
    };
    const next = [snap, ...snapshots.slice(0, 14)];
    setSnapshots(next);
    saveSnapshots(next);
    setModalState({
      kind: "success",
      title: "Snapshot Saved",
      message: `Local snapshot "${snap.name}" saved (${snap.savedAt}). You can reload it anytime from the Preset dropdown.`,
    });
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(syncLegacyFields(config), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = (config.exerciseName || "exercise-config")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ExerciseConfigData>;
        const imported = normalizeExerciseConfig(parsed);
        imported.status = "draft";
        imported.submittedAt = null;
        setConfig(imported);
        saveExerciseConfigLocal(imported);
        setModalState({
          kind: "success",
          title: "Exercise Imported",
          message: `Loaded "${imported.exerciseName}" from ${file.name}. Review settings and click Submit Exercise Configuration when ready.`,
        });
      } catch {
        setModalState({
          kind: "error",
          title: "Import Failed",
          message: "The selected file is not a valid DrillSim-ZR JSON configuration.",
        });
      }
    };
    reader.readAsText(file);
  }

  async function persistToBackend(targetConfig: ExerciseConfigData, isSubmit: boolean) {
    saveExerciseConfigLocal(targetConfig);
    setConfig(targetConfig);
    setIsSaving(true);
    try {
      await saveExerciseConfigApi(targetConfig);
      setModalState({
        kind: "success",
        title: isSubmit
          ? "Exercise Configuration Submitted"
          : "Draft Configuration Saved",
        message: isSubmit
          ? `"${targetConfig.exerciseName}" is saved to MariaDB and marked READY for Student Session (${targetConfig.rigType || "No Rig"}, ${formatNumberDisplay(targetConfig.wellbore.mdFt)} ft MD / ${metrics.calculatedTvdFt.toFixed(0)} ft TVD, ${targetConfig.fluid.activeSystem.mudWeightPpg} ppg MW, MAASP ${Math.round(metrics.maaspPsi)} psi, ${metrics.activeFailuresCount} armed failure(s)).`
          : `Draft saved to MariaDB for ${targetConfig.rigType || "No Rig Selected"}.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save configuration.";
      setModalState({
        kind: "error",
        title: isSubmit ? "Submit Failed (Backend Error)" : "Save Failed",
        message: `${message} Changes are cached locally in this browser.`,
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveDraft() {
    const next = syncLegacyFields({ ...config, status: "draft" });
    await persistToBackend(next, false);
  }

  async function handleSubmitExercise() {
    if (validation.errors.length > 0) {
      const list = validation.errors.map((e) => `• [${e.section.toUpperCase()}] ${e.message}`).join("\n");
      setModalState({
        kind: "error",
        title: `Cannot Submit — ${validation.errors.length} Validation Issue(s)`,
        message: `Please fix these issues before submitting:\n${list}`,
      });
      return;
    }

    const submitted = syncLegacyFields({
      ...config,
      status: "submitted",
      submittedAt: new Date().toISOString(),
    });
    await persistToBackend(submitted, true);
  }

  function getTileSummary(id: ExerciseSectionId): string {
    switch (id) {
      case "rig":
        return `${config.rigType || "Not set"} · ${config.kelly || "-"}`;
      case "wellbore":
        return `${config.wellbore.profileType} · MD ${formatNumberDisplay(config.wellbore.mdFt)} ft / TVD ${metrics.calculatedTvdFt.toFixed(0)} ft`;
      case "tubulars":
        return `${config.tubulars.mode} · Bit ${config.tubulars.bit.sizeIn}" · Float: ${config.tubulars.floatValve}`;
      case "formation":
        return `${config.formation.geologyLayers.length} layers · ${config.formation.kickSetup.mode} · ${metrics.activeFailuresCount} failure(s)`;
      case "fluid":
        return `MW ${config.fluid.activeSystem.mudWeightPpg} ppg · Active ${config.fluid.activeSystem.pitContentsBbl} bbl · Resv ${config.fluid.reserveSystem.mudWeightPpg} ppg`;
      case "equipment":
        return `MP1 ${metrics.mp1OutputBblStk.toFixed(3)} bbl/stk · ${config.equipment.initialLineUp.shutInType}`;
    }
  }

  function getSectionIssueCount(id: ExerciseSectionId) {
    return {
      errors: validation.errors.filter((e) => e.section === id).length,
      warnings: validation.warnings.filter((w) => w.section === id).length,
    };
  }

  const currentSectionMeta =
    EXERCISE_SECTIONS.find((sec) => sec.id === activeSection) || EXERCISE_SECTIONS[0];
  const currentSectionIndex = activeSection ? getSectionOrder(activeSection) : -1;

  const submittedLabel = config.submittedAt
    ? new Date(config.submittedAt).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="excfg-root">
      {activeSection === null ? (
        <div
          key="excfg-launchpad"
          id="excfg-menu-launchpad"
          className="excfg-stage excfg-stage--backward excfg-menu-wrap"
        >
          <div className="dash-overview-head excfg-launchpad-head">
            <div>
              <h1 id="excfg-heading" className="dash-page-title">
                Exercise Configuration Menu
              </h1>
              <p className="dash-page-subtitle">
                Combined DrillSIM-20 &amp; DS3 instructor setup. Configure all 6 modules, then submit for Student Session.
              </p>
            </div>
            <span
              id="excfg-status-pill"
              className={`excfg-status-pill${config.status === "submitted" ? " is-submitted" : " is-draft"}`}
            >
              {config.status === "submitted"
                ? `Submitted${submittedLabel ? ` · ${submittedLabel}` : ""}`
                : "Draft"}
            </span>
          </div>

          {/* Global Toolbar: Exercise Name, Presets/Snapshots, Units, Export/Import, Pre-Recorded Sheet */}
          <section className="excfg-toolbar" aria-label="Exercise preset and unit controls">
            <div className="excfg-toolbar-row">
              <div className="excfg-name-wrap">
                <label htmlFor="excfg-exercise-name" className="excfg-mini-label">
                  Exercise Name
                </label>
                <input
                  id="excfg-exercise-name"
                  type="text"
                  className="field-input excfg-name-input"
                  value={config.exerciseName}
                  onChange={(e) =>
                    applyConfigUpdate((prev) => ({
                      ...prev,
                      exerciseName: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="excfg-preset-wrap">
                <label htmlFor="excfg-preset-select" className="excfg-mini-label">
                  Preset / Snapshot
                </label>
                <select
                  id="excfg-preset-select"
                  className="dash-select excfg-preset-select"
                  value={
                    BUILT_IN_PRESETS.some((p) => p.id === config.presetId)
                      ? config.presetId
                      : ""
                  }
                  onChange={(e) => handleLoadPresetOrSnapshot(e.target.value)}
                >
                  <option value="" disabled>
                    Select preset or snapshot...
                  </option>
                  <optgroup label="Built-in Presets (DrillSIM-20 / DS3)">
                    {BUILT_IN_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.badge}] {p.name}
                      </option>
                    ))}
                  </optgroup>
                  {snapshots.length > 0 && (
                    <optgroup label="Saved Snapshots">
                      {snapshots.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.savedAt})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div className="excfg-units-wrap">
                <span className="excfg-mini-label">Unit System</span>
                <div className="excfg-pill-group" role="group" aria-label="Unit system">
                  {(["OILFIELD", "METRIC", "SI"] as UnitSystemOption[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      id={`excfg-unit-${u.toLowerCase()}`}
                      className={`excfg-pill-btn${config.unitSystem === u ? " is-active" : ""}`}
                      onClick={() =>
                        applyConfigUpdate((prev) => ({ ...prev, unitSystem: u }))
                      }
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="excfg-toolbar-actions">
              <button
                type="button"
                id="excfg-save-snapshot-btn"
                className="dash-btn-secondary"
                onClick={handleSaveSnapshot}
              >
                Save Snapshot
              </button>
              <button
                type="button"
                id="excfg-export-json-btn"
                className="dash-btn-secondary"
                onClick={handleExportJson}
              >
                Export JSON
              </button>
              <button
                type="button"
                id="excfg-import-json-btn"
                className="dash-btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={handleImportJson}
              />
              <button
                type="button"
                id="excfg-prerecorded-btn"
                className="dash-btn-secondary excfg-sheet-trigger"
                onClick={() => setSheetOpen(true)}
              >
                Pre-Recorded Data Sheet
              </button>
            </div>
          </section>

          <section
            className="excfg-tile-grid"
            aria-label="Exercise Configuration Menu"
          >
            {EXERCISE_SECTIONS.map((section) => {
              const issues = getSectionIssueCount(section.id);
              return (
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
                    <span className="excfg-tile-title-row">
                      <span className="excfg-tile-title">{section.title}</span>
                      {issues.errors > 0 && (
                        <span className="excfg-tile-badge is-error">
                          {issues.errors} err
                        </span>
                      )}
                      {issues.errors === 0 && issues.warnings > 0 && (
                        <span className="excfg-tile-badge is-warn">
                          {issues.warnings} warn
                        </span>
                      )}
                    </span>
                    <span className="excfg-tile-desc">{section.subtitle}</span>
                    <span className="excfg-tile-meta">{getTileSummary(section.id)}</span>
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
              );
            })}
          </section>

          {(validation.errors.length > 0 || validation.warnings.length > 0) && (
            <div className="excfg-validation-stack" role="status" aria-live="polite">
              {validation.errors.map((issue, i) => (
                <button
                  key={`err-${i}`}
                  type="button"
                  className="excfg-validation-box is-error"
                  onClick={() => handleOpenSection(issue.section)}
                >
                  <strong>[{issue.section.toUpperCase()}]</strong>
                  <span>{issue.message}</span>
                </button>
              ))}
              {validation.warnings.map((issue, i) => (
                <button
                  key={`warn-${i}`}
                  type="button"
                  className="excfg-validation-box is-warn"
                  onClick={() => handleOpenSection(issue.section)}
                >
                  <strong>[{issue.section.toUpperCase()}]</strong>
                  <span>{issue.message}</span>
                </button>
              ))}
            </div>
          )}

          <div className="excfg-submit-bar">
            <div id="excfg-freeze-banner" className="excfg-notice-banner" role="status">
              <span className="excfg-notice-badge" aria-hidden="true">
                i
              </span>
              <span>
                The simulator <strong>MUST</strong> be in{" "}
                <strong className="excfg-notice-highlight is-underlined">FREEZE</strong> before submitting.
              </span>
            </div>

            <div className="excfg-submit-actions">
              <button
                type="button"
                id="excfg-save-draft-btn"
                className="dash-btn-secondary"
                disabled={isSaving}
                onClick={() => {
                  void handleSaveDraft();
                }}
              >
                {isSaving ? "Saving..." : "Save Draft"}
              </button>
              <button
                type="button"
                id="excfg-submit-btn"
                className="dash-btn-primary excfg-submit-primary"
                disabled={isSaving}
                onClick={() => {
                  void handleSubmitExercise();
                }}
              >
                {isSaving ? "Submitting..." : "Submit Exercise Configuration"}
              </button>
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
            onSave={() => {
              void handleSaveDraft();
            }}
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

            <ExerciseSectionEditors
              section={activeSection}
              config={config}
              metrics={metrics}
              onChange={applyConfigUpdate}
            />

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

              <div className="excfg-editor-nav">
                <button
                  type="button"
                  id="excfg-save-section-btn"
                  className="dash-btn-secondary"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSaveDraft();
                  }}
                >
                  {isSaving ? "Saving..." : "Save Draft"}
                </button>
                <button
                  type="button"
                  id="excfg-submit-section-btn"
                  className="dash-btn-primary"
                  disabled={isSaving}
                  onClick={() => {
                    void handleSubmitExercise();
                  }}
                >
                  {isSaving ? "Submitting..." : "Submit Exercise"}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <PreRecordedDataModal
        open={sheetOpen}
        config={config}
        metrics={metrics}
        onClose={() => setSheetOpen(false)}
      />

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
