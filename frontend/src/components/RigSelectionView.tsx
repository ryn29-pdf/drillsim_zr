import React, { useState } from "react";

export type RigTypeOption =
  | "Land Rig or Platform"
  | "Semi-Submersible"
  | "Platform Workover"
  | "Land Workover";

export type LineUnitOption = "in" | "mm";

export interface RigSelectionFields {
  rigType: RigTypeOption | "";
  kelly: string;
  drillingBop: "Fitted" | "Not Fitted";
  drillStringCompensator: "Not Available" | "Fitted" | "Not Fitted";
  cementingEquipment: "Fitted" | "Not Fitted";
  chokeKillLineId: string;
  chokeKillLineUnit: LineUnitOption;
  chokeLineFrictionFactor: string;
  killLineFrictionFactor: string;
  flowNippleId: string;
  flowNippleUnit: LineUnitOption;
  airGapFt: string;
  flowlineToGroundFt: string;
  rkbToSeabedFt: string;
  seaDepthFt: string;
  rkbToBitDepthFt: string;
  travelingAssemblyWeightKip: string;
}

type RigSubPageId =
  | "rigType"
  | "kelly"
  | "bop"
  | "dsc"
  | "cementing"
  | "flowline"
  | "chokeId"
  | "chokeFf"
  | "killFf"
  | "flowNipple"
  | "rkbSeabed"
  | "seaDepth"
  | "rkbBit"
  | "travelingWeight";

interface RigSelectionViewProps {
  config: RigSelectionFields;
  onUpdateField: <K extends keyof RigSelectionFields>(
    key: K,
    value: RigSelectionFields[K]
  ) => void;
  onResetRig: () => void;
  onSave: () => void;
  onBackToMenu: () => void;
}

export const RIG_TYPES: RigTypeOption[] = [
  "Land Rig or Platform",
  "Semi-Submersible",
  "Platform Workover",
  "Land Workover",
];

export const KELLY_STATES = ["-", "Hexagonal Kelly", "Square Kelly", "Top Drive"];

export function cycleNext<T>(items: T[], current: T): T {
  const idx = items.indexOf(current);
  if (idx === -1) return items[0];
  return items[(idx + 1) % items.length];
}

const SUBPAGE_META: Record<
  Exclude<RigSubPageId, "rigType">,
  { title: string; subtitle: string }
> = {
  kelly: {
    title: "Kelly",
    subtitle: "Select kelly bar configuration or top drive system.",
  },
  bop: {
    title: "Drilling BOP",
    subtitle: "Configure blowout preventer stack availability for this rig.",
  },
  dsc: {
    title: "Drill String Compensator",
    subtitle: "Set heave motion compensator equipment state.",
  },
  cementing: {
    title: "Cementing Equipment",
    subtitle: "Set surface cementing unit availability on rig floor.",
  },
  flowline: {
    title: "Flowline to Ground Level",
    subtitle:
      "Define elevation height between bell nipple flowline and ground level.",
  },
  chokeId: {
    title: "Choke / Kill Line ID",
    subtitle: "Specify internal diameter and unit for choke and kill manifolds.",
  },
  chokeFf: {
    title: "Choke Line Friction Factor",
    subtitle:
      "Configure multiplier factor for choke line frictional pressure loss.",
  },
  killFf: {
    title: "Kill Line Friction Factor",
    subtitle:
      "Configure multiplier factor for kill line frictional pressure loss.",
  },
  flowNipple: {
    title: "Flow Nipple ID",
    subtitle: "Specify flow nipple internal diameter and unit.",
  },
  rkbSeabed: {
    title: "RKB to Seabed",
    subtitle:
      "Distance from the Rotary Kelly Bushing (RKB) to the seabed for floating/subsea rigs.",
  },
  seaDepth: {
    title: "Sea Depth",
    subtitle:
      "Water depth from sea level to seabed. Air Gap is automatically computed as RKB to Seabed minus Sea Depth.",
  },
  rkbBit: {
    title: "RKB to Bit Depth",
    subtitle:
      "Initial bit depth measured from RKB (ideally a multiple of 30 ft drill pipe stand length).",
  },
  travelingWeight: {
    title: "Traveling Assembly Weight",
    subtitle:
      "Combined weight of traveling block, swivel / Top Drive, and elevators for Hook Load calculation.",
  },
};

function LandRigArtSvg() {
  const whiteBays = [84, 100, 116, 132, 148, 164, 180, 196, 212];

  return (
    <svg
      viewBox="8 6 164 329"
      preserveAspectRatio="xMidYMax meet"
      className="rigtype-art-svg rigtype-art--tall"
      role="img"
      aria-label="Land Rig or Platform illustration"
    >
      {/* Top-Left Beacon (White pole + Orange dome) */}
      <rect
        x="83"
        y="15"
        width="3.2"
        height="19"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />
      <rect x="82" y="13" width="5.2" height="2.2" fill="#FFFFFF" />
      <circle cx="84.6" cy="10.5" r="2.8" fill="#F4631E" />

      {/* Top-Right Orange Flag with ZR Text */}
      <line x1="111.5" y1="20" x2="111.5" y2="34" stroke="#FFFFFF" strokeWidth="2.4" />
      <rect x="112.5" y="20.5" width="30" height="13" fill="#F4631E" />
      <text
        x="127.5"
        y="30"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.8"
        fontWeight="700"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="0.5"
      >
        ZR
      </text>

      {/* Orange Crown Block Section */}
      <line x1="82" y1="34" x2="82" y2="84" stroke="#F4631E" strokeWidth="3.2" />
      <line x1="112" y1="34" x2="112" y2="84" stroke="#F4631E" strokeWidth="3.2" />
      <line x1="80.4" y1="34" x2="113.6" y2="34" stroke="#F4631E" strokeWidth="2.8" />
      <line x1="82" y1="48" x2="112" y2="48" stroke="#F4631E" strokeWidth="2.6" />
      {/* Crown Sheave & Right Bay Ladder */}
      <path
        d="M 88 47 A 8.5 8.5 0 0 1 105 47"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.4"
      />
      <line x1="105.5" y1="34" x2="105.5" y2="48" stroke="#F4631E" strokeWidth="1.8" />
      <line x1="105.5" y1="41" x2="112" y2="41" stroke="#F4631E" strokeWidth="1.8" />
      {/* Two Orange X-Brace Bays */}
      <line x1="82" y1="48" x2="112" y2="66" stroke="#F4631E" strokeWidth="2.2" />
      <line x1="112" y1="48" x2="82" y2="66" stroke="#F4631E" strokeWidth="2.2" />
      <line x1="82" y1="66" x2="112" y2="66" stroke="#F4631E" strokeWidth="2.4" />
      <line x1="82" y1="66" x2="112" y2="84" stroke="#F4631E" strokeWidth="2.2" />
      <line x1="112" y1="66" x2="82" y2="84" stroke="#F4631E" strokeWidth="2.2" />
      <line x1="82" y1="84" x2="112" y2="84" stroke="#F4631E" strokeWidth="2.4" />

      {/* Straight White Mast Section */}
      <line x1="82" y1="84" x2="82" y2="228" stroke="#FFFFFF" strokeWidth="2.8" />
      <line x1="112" y1="84" x2="112" y2="228" stroke="#FFFFFF" strokeWidth="2.8" />
      {whiteBays.map((yTop) => {
        const yBot = yTop + 16;
        return (
          <g key={yTop}>
            <line x1="82" y1={yTop} x2="112" y2={yBot} stroke="#FFFFFF" strokeWidth="1.8" />
            <line x1="112" y1={yTop} x2="82" y2={yBot} stroke="#FFFFFF" strokeWidth="1.8" />
            <line x1="82" y1={yBot} x2="112" y2={yBot} stroke="#FFFFFF" strokeWidth="1.9" />
          </g>
        );
      })}

      {/* Right Monkeyboard Cage */}
      <rect
        x="118"
        y="87"
        width="23"
        height="13"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.6"
      />
      <line x1="112" y1="100" x2="141" y2="100" stroke="#FFFFFF" strokeWidth="2.8" />
      <line x1="125.5" y1="87" x2="125.5" y2="100" stroke="#FFFFFF" strokeWidth="1.6" />
      <line x1="133" y1="87" x2="133" y2="100" stroke="#FFFFFF" strokeWidth="1.6" />
      <line x1="118" y1="93.5" x2="141" y2="93.5" stroke="#FFFFFF" strokeWidth="1.6" />
      <line x1="112" y1="119" x2="135" y2="100" stroke="#FFFFFF" strokeWidth="2.6" />

      {/* Bottom Mast Diagonal Braces & Floor Pads */}
      <line x1="82" y1="197" x2="61" y2="228" stroke="#FFFFFF" strokeWidth="2.6" />
      <line x1="82" y1="197" x2="105" y2="228" stroke="#FFFFFF" strokeWidth="2.6" />
      <rect x="59" y="225.5" width="5" height="2.5" fill="#FFFFFF" />
      <rect x="79.5" y="225.5" width="5" height="2.5" fill="#FFFFFF" />
      <rect x="102.5" y="225.5" width="5" height="2.5" fill="#FFFFFF" />

      {/* Solid White Substructure */}
      <rect x="12" y="228" width="156" height="17" fill="#FFFFFF" />
      <rect x="18" y="245" width="7" height="79" fill="#FFFFFF" />
      <rect x="44" y="245" width="7" height="79" fill="#FFFFFF" />
      <line x1="25" y1="324" x2="44" y2="245" stroke="#FFFFFF" strokeWidth="4" />

      <rect x="129" y="245" width="7" height="79" fill="#FFFFFF" />
      <rect x="155" y="245" width="7" height="79" fill="#FFFFFF" />
      <line x1="136" y1="324" x2="155" y2="245" stroke="#FFFFFF" strokeWidth="4" />

      <rect x="10" y="324" width="160" height="9" fill="#FFFFFF" />
    </svg>
  );
}

function SemiSubArtSvg() {
  return (
    <img
      src="/assets/rig-semi-submersible.png"
      alt="Semi-Submersible rig illustration"
      className="rigtype-art-img rigtype-art--mid"
    />
  );
}

function PlatformWorkoverArtSvg() {
  return (
    <img
      src="/assets/rig-platform-workover.png"
      alt="Platform Workover rig illustration"
      width={863}
      height={836}
      className="rigtype-art-img rigtype-art--mid"
    />
  );
}

function LandWorkoverArtSvg() {
  return (
    <img
      src="/assets/rig-land-workover.png"
      alt="Land Workover mobile rig illustration"
      className="rigtype-art-img rigtype-art--tall"
    />
  );
}

function SelectedRigPreview({ rigType }: { rigType: RigTypeOption }) {
  if (rigType === "Semi-Submersible") {
    return (
      <div className="rigtype-art-stage rigsel-selected-stage is-ocean-semi">
        <SemiSubArtSvg />
      </div>
    );
  }
  if (rigType === "Platform Workover") {
    return (
      <div className="rigtype-art-stage rigsel-selected-stage is-ocean-platform">
        <PlatformWorkoverArtSvg />
      </div>
    );
  }
  if (rigType === "Land Workover") {
    return (
      <div className="rigtype-art-stage rigsel-selected-stage is-ground-landwo">
        <LandWorkoverArtSvg />
      </div>
    );
  }
  return (
    <div className="rigtype-art-stage rigsel-selected-stage">
      <LandRigArtSvg />
    </div>
  );
}

function RedPipeBadge() {
  return (
    <span className="rigsel-pipe-badge" aria-hidden="true">
      <svg width="24" height="20" viewBox="0 0 24 20" fill="none">
        <ellipse cx="6.5" cy="10" rx="3" ry="5.5" fill="#EA580C" />
        <path
          d="M6.5 4.5h11c1.7 0 3 2.46 3 5.5s-1.3 5.5-3 5.5h-11"
          fill="#C84308"
        />
        <ellipse cx="17.5" cy="10" rx="2.6" ry="5.2" fill="#F4631E" />
      </svg>
    </span>
  );
}

export const RigSelectionView: React.FC<RigSelectionViewProps> = ({
  config,
  onUpdateField,
  onResetRig,
  onSave,
  onBackToMenu,
}) => {
  const [activeSubPage, setActiveSubPage] = useState<RigSubPageId | null>(null);

  const bopFitted = config.drillingBop === "Fitted";
  const cementingFitted = config.cementingEquipment === "Fitted";
  const dscFitted = config.drillStringCompensator === "Fitted";
  const killFfEmpty = config.killLineFrictionFactor.trim() === "";
  const isSubseaRig = config.rigType === "Semi-Submersible";

  function handleSubseaDepthChange(
    field: "rkbToSeabedFt" | "seaDepthFt",
    value: string
  ) {
    onUpdateField(field, value);
    const rkbVal = Number(field === "rkbToSeabedFt" ? value : config.rkbToSeabedFt);
    const seaVal = Number(field === "seaDepthFt" ? value : config.seaDepthFt);
    if (Number.isFinite(rkbVal) && Number.isFinite(seaVal)) {
      const gap = Math.max(0, rkbVal - seaVal);
      onUpdateField("airGapFt", gap.toFixed(2));
    }
  }

  if (activeSubPage === "rigType") {
    return (
      <div className="rigsel-root" aria-label="Select Rig Type">
        <div className="dash-overview-head">
          <div>
            <h1 id="excfg-editor-title" className="dash-page-title">
              Select Rig Type
            </h1>
            <p className="dash-page-subtitle">
              Choose the rig type that will be used in the simulation exercise.
            </p>
          </div>
        </div>

        <div className="rigtype-workspace" aria-label="Select Rig Type">
          <div className="rigtype-groups">
            {/* Group 1: Drilling Rigs */}
            <div className="rigtype-group-card">
              <div className="rigtype-group-header">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2L6 20h12L12 2z" />
                  <path d="M4 20h16" />
                  <path d="M8.5 12h7" />
                </svg>
                <span>Drilling Rigs</span>
              </div>

              <div className="rigtype-cards-row">
                <button
                  type="button"
                  id="rigtype-card-land"
                  className={`rigtype-option-card ${
                    config.rigType === "Land Rig or Platform" ? "is-active" : ""
                  }`}
                  onClick={() => onUpdateField("rigType", "Land Rig or Platform")}
                >
                  {config.rigType === "Land Rig or Platform" && (
                    <span className="rigtype-check-badge" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                  <div className="rigtype-art-stage">
                    <LandRigArtSvg />
                  </div>
                  <div className="rigtype-option-label">
                    <span>Land Rig or Platform</span>
                  </div>
                </button>

                <button
                  type="button"
                  id="rigtype-card-semi"
                  className={`rigtype-option-card ${
                    config.rigType === "Semi-Submersible" ? "is-active" : ""
                  }`}
                  onClick={() => onUpdateField("rigType", "Semi-Submersible")}
                >
                  {config.rigType === "Semi-Submersible" && (
                    <span className="rigtype-check-badge" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                  <div className="rigtype-art-stage is-ocean-semi">
                    <SemiSubArtSvg />
                  </div>
                  <div className="rigtype-option-label">
                    <span>Semi-Submersible</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 2: Workover Rigs */}
            <div className="rigtype-group-card">
              <div className="rigtype-group-header">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2L6 20h12L12 2z" />
                  <path d="M4 20h16" />
                  <path d="M9 9h6" />
                </svg>
                <span>Workover Rigs</span>
              </div>

              <div className="rigtype-cards-row">
                <button
                  type="button"
                  id="rigtype-card-platform-wo"
                  className={`rigtype-option-card ${
                    config.rigType === "Platform Workover" ? "is-active" : ""
                  }`}
                  onClick={() => onUpdateField("rigType", "Platform Workover")}
                >
                  {config.rigType === "Platform Workover" && (
                    <span className="rigtype-check-badge" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                  <div className="rigtype-art-stage is-ocean-platform">
                    <PlatformWorkoverArtSvg />
                  </div>
                  <div className="rigtype-option-label">
                    <span>Platform Workover</span>
                  </div>
                </button>

                <button
                  type="button"
                  id="rigtype-card-land-wo"
                  className={`rigtype-option-card ${
                    config.rigType === "Land Workover" ? "is-active" : ""
                  }`}
                  onClick={() => onUpdateField("rigType", "Land Workover")}
                >
                  {config.rigType === "Land Workover" && (
                    <span className="rigtype-check-badge" aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                  <div className="rigtype-art-stage is-ground-landwo">
                    <LandWorkoverArtSvg />
                  </div>
                  <div className="rigtype-option-label">
                    <span>Land Workover</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <footer className="rigtype-footer">
            <button
              type="button"
              id="rigtype-prev-btn"
              className="dash-btn-secondary"
              onClick={() => setActiveSubPage(null)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Previous</span>
            </button>

            <button
              type="button"
              id="rigtype-menu-btn"
              className="dash-btn-primary"
              onClick={onBackToMenu}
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
                <path d="M3 10.5L12 3l9 7.5" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
              </svg>
              <span>Menu</span>
            </button>
          </footer>
        </div>
      </div>
    );
  }

  if (activeSubPage !== null) {
    const meta = SUBPAGE_META[activeSubPage];
    return (
      <div className="rigsel-root" aria-label={meta.title}>
        <div className="dash-overview-head">
          <div>
            <h1 id="excfg-editor-title" className="dash-page-title">
              {meta.title}
            </h1>
            <p className="dash-page-subtitle">{meta.subtitle}</p>
          </div>
        </div>

        <section className="dash-panel rigsel-subpage">
          <div className="rigsel-subpage-topbar">
            <button
              type="button"
              id="rigsel-sub-back-btn"
              className="dash-btn-secondary"
              onClick={() => setActiveSubPage(null)}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Back to Rig Selection</span>
            </button>
          </div>

          <div className="rigsel-subpage-body">
            {activeSubPage === "kelly" && (
              <div className="rigsel-choice-grid">
                {KELLY_STATES.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`rigsel-choice-btn ${
                      config.kelly === opt ? "is-active" : ""
                    }`}
                    onClick={() => onUpdateField("kelly", opt)}
                  >
                    <span>{opt === "-" ? "None (-)" : opt}</span>
                  </button>
                ))}
              </div>
            )}

            {activeSubPage === "bop" && (
              <div className="rigsel-choice-grid">
                {(["Fitted", "Not Fitted"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`rigsel-choice-btn ${
                      config.drillingBop === opt ? "is-active" : ""
                    }`}
                    onClick={() => onUpdateField("drillingBop", opt)}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            )}

            {activeSubPage === "dsc" && (
              <div className="rigsel-choice-grid">
                {(["Not Available", "Fitted", "Not Fitted"] as const).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`rigsel-choice-btn ${
                        config.drillStringCompensator === opt ? "is-active" : ""
                      }`}
                      onClick={() =>
                        onUpdateField("drillStringCompensator", opt)
                      }
                    >
                      <span>{opt}</span>
                    </button>
                  )
                )}
              </div>
            )}

            {activeSubPage === "cementing" && (
              <div className="rigsel-choice-grid">
                {(["Fitted", "Not Fitted"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`rigsel-choice-btn ${
                      config.cementingEquipment === opt ? "is-active" : ""
                    }`}
                    onClick={() => onUpdateField("cementingEquipment", opt)}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            )}

            {activeSubPage === "flowline" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-flowline" className="field-label">
                    Flowline to Ground Level (ft)
                  </label>
                  <input
                    id="rigsel-sub-flowline"
                    type="text"
                    inputMode="decimal"
                    className="field-input"
                    value={config.flowlineToGroundFt}
                    onChange={(e) =>
                      onUpdateField("flowlineToGroundFt", e.target.value)
                    }
                  />
                </div>
              </div>
            )}

            {activeSubPage === "chokeId" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-chokeid" className="field-label">
                    Choke / Kill Line ID
                  </label>
                  <input
                    id="rigsel-sub-chokeid"
                    type="text"
                    inputMode="decimal"
                    className="field-input"
                    value={config.chokeKillLineId}
                    onChange={(e) =>
                      onUpdateField("chokeKillLineId", e.target.value)
                    }
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="rigsel-sub-chokeunit" className="field-label">
                    Unit
                  </label>
                  <select
                    id="rigsel-sub-chokeunit"
                    className="dash-select"
                    value={config.chokeKillLineUnit}
                    onChange={(e) =>
                      onUpdateField(
                        "chokeKillLineUnit",
                        e.target.value as LineUnitOption
                      )
                    }
                  >
                    <option value="in">in</option>
                    <option value="mm">mm</option>
                  </select>
                </div>
              </div>
            )}

            {activeSubPage === "chokeFf" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-chokeff" className="field-label">
                    Choke Line Friction Factor
                  </label>
                  <input
                    id="rigsel-sub-chokeff"
                    type="number"
                    step="0.05"
                    min="0"
                    className="field-input"
                    value={config.chokeLineFrictionFactor}
                    onChange={(e) =>
                      onUpdateField("chokeLineFrictionFactor", e.target.value)
                    }
                  />
                </div>
              </div>
            )}

            {activeSubPage === "killFf" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-killff" className="field-label">
                    Kill Line Friction Factor
                  </label>
                  <input
                    id="rigsel-sub-killff"
                    type="number"
                    step="0.05"
                    min="0"
                    placeholder="-"
                    className="field-input"
                    value={config.killLineFrictionFactor}
                    onChange={(e) =>
                      onUpdateField("killLineFrictionFactor", e.target.value)
                    }
                  />
                </div>
              </div>
            )}

            {activeSubPage === "flowNipple" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-flowid" className="field-label">
                    Flow Nipple ID
                  </label>
                  <input
                    id="rigsel-sub-flowid"
                    type="text"
                    inputMode="decimal"
                    className="field-input"
                    value={config.flowNippleId}
                    onChange={(e) =>
                      onUpdateField("flowNippleId", e.target.value)
                    }
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="rigsel-sub-flowunit" className="field-label">
                    Unit
                  </label>
                  <select
                    id="rigsel-sub-flowunit"
                    className="dash-select"
                    value={config.flowNippleUnit}
                    onChange={(e) =>
                      onUpdateField(
                        "flowNippleUnit",
                        e.target.value as LineUnitOption
                      )
                    }
                  >
                    <option value="in">in</option>
                    <option value="mm">mm</option>
                  </select>
                </div>
              </div>
            )}

            {activeSubPage === "rkbSeabed" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-rkb-seabed" className="field-label">
                    RKB to Seabed (ft)
                  </label>
                  <input
                    id="rigsel-sub-rkb-seabed"
                    type="number"
                    step="1"
                    min="0"
                    className="field-input"
                    value={config.rkbToSeabedFt}
                    onChange={(e) =>
                      handleSubseaDepthChange("rkbToSeabedFt", e.target.value)
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Auto Air Gap (ft)</label>
                  <input
                    type="text"
                    readOnly
                    className="field-input"
                    value={`${config.airGapFt || "0.00"} ft`}
                  />
                </div>
              </div>
            )}

            {activeSubPage === "seaDepth" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-sea-depth" className="field-label">
                    Sea Depth (ft)
                  </label>
                  <input
                    id="rigsel-sub-sea-depth"
                    type="number"
                    step="1"
                    min="0"
                    className="field-input"
                    value={config.seaDepthFt}
                    onChange={(e) =>
                      handleSubseaDepthChange("seaDepthFt", e.target.value)
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Auto Air Gap (ft)</label>
                  <input
                    type="text"
                    readOnly
                    className="field-input"
                    value={`${config.airGapFt || "0.00"} ft`}
                  />
                </div>
              </div>
            )}

            {activeSubPage === "rkbBit" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-rkb-bit" className="field-label">
                    RKB to Bit Depth (ft)
                  </label>
                  <input
                    id="rigsel-sub-rkb-bit"
                    type="number"
                    step="30"
                    min="0"
                    className="field-input"
                    value={config.rkbToBitDepthFt}
                    onChange={(e) =>
                      onUpdateField("rkbToBitDepthFt", e.target.value)
                    }
                  />
                </div>
              </div>
            )}

            {activeSubPage === "travelingWeight" && (
              <div className="rigsel-sub-field-row">
                <div className="field-group">
                  <label htmlFor="rigsel-sub-traveling-wt" className="field-label">
                    Traveling Assembly Weight (kip)
                  </label>
                  <input
                    id="rigsel-sub-traveling-wt"
                    type="number"
                    step="1"
                    min="0"
                    className="field-input"
                    value={config.travelingAssemblyWeightKip}
                    onChange={(e) =>
                      onUpdateField("travelingAssemblyWeightKip", e.target.value)
                    }
                  />
                </div>
              </div>
            )}
          </div>

          <footer className="rigsel-subpage-footer">
            <button
              type="button"
              id="rigsel-sub-done-btn"
              className="dash-btn-primary"
              onClick={() => setActiveSubPage(null)}
            >
              Done &amp; Return to Rig Selection
            </button>
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div className="rigsel-root" aria-label="Rig Selection Configuration">
      {/* Page Header Outside Dash Panel (Matches All Dashboard Pages) */}
      <div className="dash-overview-head">
        <div>
          <h1 id="excfg-editor-title" className="dash-page-title">
            Rig Selection
          </h1>
          <p className="dash-page-subtitle">
            Configure rig and surface equipment for your drilling simulation
          </p>
        </div>
      </div>

      {/* Main Dash Panel Container */}
      <section className="dash-panel rigsel-panel" aria-label="Rig Selection">
        <div className="rigsel-grid">
          {/* Column 1: Currently Selected Rig */}
          <section
            className="rigsel-card rigsel-card-left"
            aria-label="Currently Selected Rig"
          >
            <div className="rigsel-card-header">
              <div className="rigsel-card-header-left">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2L6 20h12L12 2z" />
                  <path d="M4 20h16" />
                  <path d="M8.5 12h7" />
                </svg>
                <span>Currently Selected Rig</span>
              </div>
              {config.rigType !== "" && (
                <span className="rigsel-header-check" aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="8.5 12.5 11 15 15.5 9.5" />
                  </svg>
                </span>
              )}
            </div>

            <div className="rigsel-card-body rigsel-left-body">
              <div className="rigsel-selected-meta">
                {config.rigType !== "" ? (
                  <>
                    <h2 className="rigsel-selected-title" id="rigsel-current-rig-title">
                      {config.rigType}
                    </h2>
                    <span className="rigsel-selected-with">With</span>
                    <span
                      className={`rigsel-bop-pill ${bopFitted ? "is-fitted" : "is-unfitted"}`}
                    >
                      {bopFitted
                        ? "Blowout Preventer (BOP)"
                        : "No Surface BOP Fitted"}
                    </span>
                  </>
                ) : (
                  <>
                    <h2
                      className="rigsel-selected-title is-empty"
                      id="rigsel-current-rig-title"
                    >
                      No Rig Selected
                    </h2>
                    <span className="rigsel-selected-with">
                      Select a rig in Rig Type
                    </span>
                  </>
                )}
              </div>

              <div className="rigsel-schematic-stage">
                {config.rigType !== "" ? (
                  <SelectedRigPreview rigType={config.rigType} />
                ) : (
                  <div className="rigsel-empty-stage" aria-live="polite">
                    <span>No rig selected</span>
                  </div>
                )}
              </div>

              <div className="rigsel-bottom-metrics">
                <div className="rigsel-mini-metric">
                  <div className="rigsel-mini-metric-icon" aria-hidden="true">
                    <img
                      src="/assets/icon-air-gap.png"
                      alt=""
                      width={34}
                      height={29}
                      className="rigsel-airgap-icon-img"
                    />
                  </div>
                  <div className="rigsel-mini-metric-text">
                    <span>Air Gap</span>
                    <strong id="rigsel-metric-airgap">
                      {config.airGapFt || "0.00"} ft
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Column 2: Button Tiles Styled Like Exercise Configuration Menu */}
          <div className="rigsel-center-col">
            {/* Card A: Configure Rig Equipment */}
            <section
              className="rigsel-card"
              aria-label="Configure Rig Equipment"
            >
              <div className="rigsel-card-header">
                <div className="rigsel-card-header-left">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span>Configure Rig Equipment</span>
                </div>
              </div>

              <div className="rigsel-card-body">
                <div className="rigsel-equip-grid">
                  {/* 1. Rig Type */}
                  <button
                    type="button"
                    id="rigsel-tile-rigtype"
                    className="rigsel-equip-tile"
                    onClick={() => setActiveSubPage("rigType")}
                  >
                    <div className="rigsel-equip-head">
                      <svg width="26" height="44" viewBox="80 5 76 144" fill="none" aria-hidden="true">
                        <rect
                          x="116"
                          y="8"
                          width="30"
                          height="16"
                          rx="4"
                          fill="#C84308"
                          stroke="#F4631E"
                          strokeWidth="1.2"
                        />
                        <text
                          x="131"
                          y="19.5"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          DS1
                        </text>
                        <polygon
                          points="97,22 123,22 125,40 95,40"
                          fill="rgba(200, 67, 8, 0.22)"
                          stroke="#F4631E"
                          strokeWidth="2.2"
                        />
                        <line x1="96" y1="31" x2="124" y2="31" stroke="#F4631E" strokeWidth="1.6" />
                        <line x1="97" y1="22" x2="125" y2="40" stroke="#F4631E" strokeWidth="1.5" />
                        <line x1="123" y1="22" x2="95" y2="40" stroke="#F4631E" strokeWidth="1.5" />
                        <polygon
                          points="95,40 125,40 135,146 85,146"
                          fill="none"
                          stroke="#E7E5E4"
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                        />
                        <line x1="93" y1="61" x2="127" y2="61" stroke="#E7E5E4" strokeWidth="1.7" />
                        <line x1="91" y1="82" x2="129" y2="82" stroke="#E7E5E4" strokeWidth="1.7" />
                        <line x1="89" y1="103" x2="131" y2="103" stroke="#E7E5E4" strokeWidth="1.7" />
                        <line x1="87" y1="124" x2="133" y2="124" stroke="#E7E5E4" strokeWidth="1.7" />
                        <line x1="95" y1="40" x2="127" y2="61" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="125" y1="40" x2="93" y2="61" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="93" y1="61" x2="129" y2="82" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="127" y1="61" x2="91" y2="82" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="91" y1="82" x2="131" y2="103" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="129" y1="82" x2="89" y2="103" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="89" y1="103" x2="133" y2="124" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="131" y1="103" x2="87" y2="124" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="87" y1="124" x2="135" y2="146" stroke="#D6D3D1" strokeWidth="1.3" />
                        <line x1="133" y1="124" x2="85" y2="146" stroke="#D6D3D1" strokeWidth="1.3" />
                        <rect
                          x="126"
                          y="69"
                          width="26"
                          height="13"
                          fill="#161616"
                          stroke="#E7E5E4"
                          strokeWidth="1.8"
                        />
                        <line x1="135" y1="69" x2="135" y2="82" stroke="#A8A29E" strokeWidth="1.3" />
                        <line x1="144" y1="69" x2="144" y2="82" stroke="#A8A29E" strokeWidth="1.3" />
                        <line x1="110" y1="40" x2="110" y2="146" stroke="#A8A29E" strokeWidth="1.8" />
                      </svg>
                      <span className="rigsel-equip-label">Rig Type</span>
                    </div>
                  </button>

                  {/* 2. Kelly */}
                  <button
                    type="button"
                    id="rigsel-tile-kelly"
                    className="rigsel-equip-tile"
                    onClick={() => setActiveSubPage("kelly")}
                  >
                    <div className="rigsel-equip-head">
                      <img
                        src="/assets/icon-kelly.png"
                        alt=""
                        width={13}
                        height={52}
                        className="rigsel-equip-icon-img"
                        aria-hidden="true"
                      />
                      <span className="rigsel-equip-label">Kelly</span>
                    </div>
                  </button>

                  {/* 3. Drilling BOP */}
                  <button
                    type="button"
                    id="rigsel-tile-bop"
                    className="rigsel-equip-tile"
                    onClick={() => setActiveSubPage("bop")}
                  >
                    <div className="rigsel-equip-head">
                      <img
                        src="/assets/icon-drilling-bop.png"
                        alt=""
                        width={32}
                        height={44}
                        className="rigsel-equip-bop-img"
                        aria-hidden="true"
                      />
                      <span className="rigsel-equip-label">Drilling BOP</span>
                    </div>
                  </button>

                  {/* 4. Drill String Compensator */}
                  <button
                    type="button"
                    id="rigsel-tile-dsc"
                    className="rigsel-equip-tile"
                    onClick={() => setActiveSubPage("dsc")}
                  >
                    <div className="rigsel-equip-head">
                      <svg width="32" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                        <rect x="8" y="8" width="5" height="24" rx="1.5" fill="#F4631E" />
                        <rect x="27" y="8" width="5" height="24" rx="1.5" fill="#F4631E" />
                        <rect x="16" y="12" width="8" height="16" rx="2" stroke="#E7E5E4" strokeWidth="1.8" />
                        <line x1="10.5" y1="6" x2="29.5" y2="6" stroke="#A8A29E" strokeWidth="2" />
                      </svg>
                      <span className="rigsel-equip-label">
                        Drill String
                        <br />
                        Compensator
                      </span>
                    </div>
                  </button>

                  {/* 5. Cementing Equipment */}
                  <button
                    type="button"
                    id="rigsel-tile-cement"
                    className="rigsel-equip-tile"
                    onClick={() => setActiveSubPage("cementing")}
                  >
                    <div className="rigsel-equip-head">
                      <svg width="32" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                        <rect x="20" y="7" width="11" height="22" rx="2" stroke="#F4631E" strokeWidth="1.8" />
                        <path d="M8 29h25" stroke="#E7E5E4" strokeWidth="2" strokeLinecap="round" />
                        <path d="M12 18h8v11h-8z" fill="rgba(244, 99, 30, 0.25)" stroke="#E7E5E4" strokeWidth="1.5" />
                      </svg>
                      <span className="rigsel-equip-label">
                        Cementing
                        <br />
                        Equipment
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </section>

            {/* Card B: Line & Equipment Parameters */}
            <section
              className="rigsel-card"
              aria-label="Line and Equipment Parameters"
            >
              <div className="rigsel-card-header">
                <div className="rigsel-card-header-left">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="4" y1="21" x2="4" y2="14" />
                    <line x1="4" y1="10" x2="4" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12" y2="3" />
                    <line x1="20" y1="21" x2="20" y2="16" />
                    <line x1="20" y1="12" x2="20" y2="3" />
                    <line x1="1" y1="14" x2="7" y2="14" />
                    <line x1="9" y1="8" x2="15" y2="8" />
                    <line x1="17" y1="16" x2="23" y2="16" />
                  </svg>
                  <span>Line &amp; Equipment Parameters</span>
                </div>
              </div>

              <div className="rigsel-card-body">
                <div className="rigsel-param-grid">
                  {/* 1. Flowline to Ground Level */}
                  <button
                    type="button"
                    id="rigsel-btn-flowline"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("flowline")}
                  >
                    <div className="rigsel-param-top">
                      <span className="rigsel-pipe-badge" aria-hidden="true">
                        <img
                          src="/assets/icon-flowline-ground.png"
                          alt=""
                          width={34}
                          height={29}
                          className="rigsel-param-icon-img"
                        />
                      </span>
                      <span className="rigsel-param-label">
                        Flowline to Ground Level
                      </span>
                    </div>
                    <span className="rigsel-param-readout" id="rigsel-val-flowline">
                      {config.flowlineToGroundFt || "0.00"} ft
                    </span>
                  </button>

                  {/* 2. Choke / Kill Line ID */}
                  <button
                    type="button"
                    id="rigsel-btn-choke-id"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("chokeId")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">
                        Choke / Kill Line ID
                      </span>
                    </div>
                    <span className="rigsel-param-readout" id="rigsel-val-chokeid">
                      {config.chokeKillLineId || "0.00"} {config.chokeKillLineUnit}
                    </span>
                  </button>

                  {/* 3. Choke Line Friction Factor */}
                  <button
                    type="button"
                    id="rigsel-btn-choke-ff"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("chokeFf")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">
                        Choke Line Friction Factor
                      </span>
                    </div>
                    <span className="rigsel-param-readout" id="rigsel-val-chokeff">
                      {config.chokeLineFrictionFactor || "-"}
                    </span>
                  </button>

                  {/* 4. Kill Line Friction Factor */}
                  <button
                    type="button"
                    id="rigsel-btn-kill-ff"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("killFf")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">
                        Kill Line Friction Factor
                      </span>
                    </div>
                    <span
                      className={`rigsel-param-readout ${killFfEmpty ? "is-empty" : ""}`}
                      id="rigsel-val-killff"
                    >
                      {!killFfEmpty ? config.killLineFrictionFactor : "-"}
                    </span>
                  </button>

                  {/* 5. Flow Nipple ID */}
                  <button
                    type="button"
                    id="rigsel-btn-flow-id"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("flowNipple")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">Flow Nipple ID</span>
                    </div>
                    <span className="rigsel-param-readout" id="rigsel-val-flowid">
                      {config.flowNippleId || "0.00"} {config.flowNippleUnit}
                    </span>
                  </button>

                  {/* 6. RKB to Bit Depth (DrillSIM-20) */}
                  <button
                    type="button"
                    id="rigsel-btn-rkb-bit"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("rkbBit")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">RKB to Bit Depth</span>
                    </div>
                    <span className="rigsel-param-readout" id="rigsel-val-rkbbit">
                      {config.rkbToBitDepthFt || "0"} ft
                    </span>
                  </button>

                  {/* 7. Traveling Assembly Weight (DS3) */}
                  <button
                    type="button"
                    id="rigsel-btn-traveling-wt"
                    className="rigsel-param-btn"
                    onClick={() => setActiveSubPage("travelingWeight")}
                  >
                    <div className="rigsel-param-top">
                      <RedPipeBadge />
                      <span className="rigsel-param-label">
                        Traveling Assembly Wt
                      </span>
                    </div>
                    <span
                      className="rigsel-param-readout"
                      id="rigsel-val-travelingwt"
                    >
                      {config.travelingAssemblyWeightKip || "0"} kip
                    </span>
                  </button>

                  {/* 8. Subsea-only: RKB to Seabed & Sea Depth */}
                  {isSubseaRig && (
                    <>
                      <button
                        type="button"
                        id="rigsel-btn-rkb-seabed"
                        className="rigsel-param-btn"
                        onClick={() => setActiveSubPage("rkbSeabed")}
                      >
                        <div className="rigsel-param-top">
                          <RedPipeBadge />
                          <span className="rigsel-param-label">
                            RKB to Seabed
                          </span>
                        </div>
                        <span
                          className="rigsel-param-readout"
                          id="rigsel-val-rkbseabed"
                        >
                          {config.rkbToSeabedFt || "0.00"} ft
                        </span>
                      </button>

                      <button
                        type="button"
                        id="rigsel-btn-sea-depth"
                        className="rigsel-param-btn"
                        onClick={() => setActiveSubPage("seaDepth")}
                      >
                        <div className="rigsel-param-top">
                          <RedPipeBadge />
                          <span className="rigsel-param-label">Sea Depth</span>
                        </div>
                        <span
                          className="rigsel-param-readout"
                          id="rigsel-val-seadepth"
                        >
                          {config.seaDepthFt || "0.00"} ft
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Column 3: Rig Configuration Summary */}
          <aside
            className="rigsel-card rigsel-card-right"
            aria-label="Rig Configuration Summary"
          >
            <div className="rigsel-card-header">
              <div className="rigsel-card-header-left">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="8" y="2" width="8" height="4" rx="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <line x1="8" y1="11" x2="16" y2="11" />
                  <line x1="8" y1="15" x2="14" y2="15" />
                </svg>
                <span>Rig Configuration Summary</span>
              </div>
            </div>

            <div className="rigsel-card-body rigsel-summary-body">
              <div className="rigsel-summary-list">
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">Rig Type</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-rigtype">
                    {config.rigType || "Not Selected"}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">Kelly</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-kelly">
                    {config.kelly || "-"}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">Drilling BOP</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-bop">
                    {config.drillingBop}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Drill String Compensator
                  </span>
                  <span
                    id="rigsel-sum-dsc"
                    className={`rigsel-summary-pill ${
                      dscFitted ? "is-green" : "is-muted"
                    }`}
                  >
                    {config.drillStringCompensator}
                  </span>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Cementing Equipment
                  </span>
                  <span
                    id="rigsel-sum-cement"
                    className={`rigsel-summary-pill ${
                      cementingFitted ? "is-green" : "is-accent"
                    }`}
                  >
                    {config.cementingEquipment}
                  </span>
                </div>
              </div>

              <div className="rigsel-summary-divider" />

              <h3 className="rigsel-summary-subheading">Key Parameters</h3>

              <div className="rigsel-summary-list">
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Flowline to Ground Level
                  </span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-flowline">
                    {config.flowlineToGroundFt || "0.00"} ft
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Choke / Kill Line ID
                  </span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-chokeid">
                    {config.chokeKillLineId || "0.00"} {config.chokeKillLineUnit}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Choke Line Friction Factor
                  </span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-chokeff">
                    {config.chokeLineFrictionFactor || "-"}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Kill Line Friction Factor
                  </span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-killff">
                    {!killFfEmpty ? config.killLineFrictionFactor : "-"}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">Flow Nipple ID</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-flowid">
                    {config.flowNippleId || "0.00"} {config.flowNippleUnit}
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">Air Gap</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-airgap">
                    {config.airGapFt || "0.00"} ft
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">RKB to Bit Depth</span>
                  <strong className="rigsel-summary-val" id="rigsel-sum-rkbbit">
                    {config.rkbToBitDepthFt || "0"} ft
                  </strong>
                </div>
                <div className="rigsel-summary-row">
                  <span className="rigsel-summary-label">
                    Traveling Assembly Wt
                  </span>
                  <strong
                    className="rigsel-summary-val"
                    id="rigsel-sum-travelingwt"
                  >
                    {config.travelingAssemblyWeightKip || "0"} kip
                  </strong>
                </div>
                {isSubseaRig && (
                  <>
                    <div className="rigsel-summary-row">
                      <span className="rigsel-summary-label">RKB to Seabed</span>
                      <strong
                        className="rigsel-summary-val"
                        id="rigsel-sum-rkbseabed"
                      >
                        {config.rkbToSeabedFt || "0.00"} ft
                      </strong>
                    </div>
                    <div className="rigsel-summary-row">
                      <span className="rigsel-summary-label">Sea Depth</span>
                      <strong
                        className="rigsel-summary-val"
                        id="rigsel-sum-seadepth"
                      >
                        {config.seaDepthFt || "0.00"} ft
                      </strong>
                    </div>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom Action Bar */}
        <footer className="rigsel-footer">
          <button
            type="button"
            id="rigsel-back-menu-btn"
            className="dash-btn-secondary"
            onClick={onBackToMenu}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>Back to Menu</span>
          </button>

          <div className="rigsel-footer-right">
            <button
              type="button"
              id="rigsel-reset-btn"
              className="dash-btn-secondary"
              onClick={onResetRig}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Reset</span>
            </button>

            <button
              type="button"
              id="excfg-save-section-btn"
              className="dash-btn-primary"
              onClick={onSave}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span>Save Configuration</span>
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
};
