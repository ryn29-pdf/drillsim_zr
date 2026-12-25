import React, { useState } from "react";
import type {
  BearingType,
  ExerciseConfigData,
  ExerciseSectionId,
  FailureItem,
  FailureTriggerMode,
  FloatValveMode,
  FormationFluidType,
  GeologyLayer,
  IadcBitCode,
  InfluxTypeOption,
  KickMode,
  MudPumpSpec,
  PumpType,
  RheologyModel,
  TargetControlMethod,
  TubularMode,
  WellProfileType,
} from "./exerciseConfigTypes";
import { calcPumpOutputBblStk, type ExerciseComputedMetrics } from "./exerciseConfigMath";
import { WellboreDiagramPanel } from "./WellboreDiagramPanel";

interface ExerciseSectionEditorsProps {
  section: Exclude<ExerciseSectionId, "rig">;
  config: ExerciseConfigData;
  metrics: ExerciseComputedMetrics;
  onChange: (updater: (prev: ExerciseConfigData) => ExerciseConfigData) => void;
}

const IADC_CODES: IadcBitCode[] = [
  "1,1,1",
  "1,1,6",
  "1,3,4",
  "2,1,1",
  "2,1,4",
  "5,1,7",
  "7,1,7",
];

const KILL_MUD_SWATCHES = [
  "#f59e0b",
  "#ef4444",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#06b6d4",
];

function MetricChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="excfg-metric-chip">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="excfg-toggle-row">
      <div className="excfg-toggle-copy">
        <span className="excfg-toggle-label">{label}</span>
        {hint && <span className="excfg-toggle-hint">{hint}</span>}
      </div>
      <input
        id={id}
        type="checkbox"
        className="excfg-switch-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={`excfg-switch${checked ? " is-on" : ""}`} aria-hidden="true">
        <span className="excfg-switch-thumb" />
      </span>
    </label>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
  step = "any",
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  step?: string;
  placeholder?: string;
}) {
  return (
    <div className="field-group">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        data-step={step}
        placeholder={placeholder}
        className="field-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export const ExerciseSectionEditors: React.FC<ExerciseSectionEditorsProps> = ({
  section,
  config,
  metrics,
  onChange,
}) => {
  const [wbTab, setWbTab] = useState<"profile" | "casing" | "perfs">("profile");
  const [tubTab, setTubTab] = useState<"string" | "bit">("string");
  const [formTab, setFormTab] = useState<"geology" | "lot" | "kick" | "failures">("geology");
  const [fluidTab, setFluidTab] = useState<"tanks" | "solids" | "lines">("tanks");
  const [eqTab, setEqTab] = useState<"pumps" | "bop" | "lineup">("pumps");

  if (section === "wellbore") {
    const wb = config.wellbore;
    const setWb = (patch: Partial<typeof wb>) =>
      onChange((prev) => ({
        ...prev,
        wellbore: { ...prev.wellbore, ...patch },
      }));

    return (
      <div className="excfg-editor-body">
        <div className="excfg-metrics-strip" aria-label="Wellbore calculated summary">
          <MetricChip label="Calculated TVD" value={`${metrics.calculatedTvdFt.toFixed(0)} ft`} />
          <MetricChip
            label="EOB (MD)"
            value={wb.profileType === "Straight" ? "N/A" : `${metrics.eobMdFt.toFixed(0)} ft`}
          />
          <MetricChip label="Open Hole Cap" value={`${metrics.openHoleCapBblFt.toFixed(4)} bbl/ft`} />
          <MetricChip label="Casing Cap" value={`${metrics.casingCapBblFt.toFixed(4)} bbl/ft`} />
          <MetricChip label="MAASP" value={`${Math.round(metrics.maaspPsi)} psi`} />
        </div>

        <div className="excfg-wb-layout">
          <div className="excfg-wb-form-col">
            <div className="excfg-subtabs" role="tablist" aria-label="Wellbore sub-sections">
          <button
            type="button"
            id="excfg-wb-tab-profile"
            role="tab"
            aria-selected={wbTab === "profile"}
            className={`excfg-subtab${wbTab === "profile" ? " is-active" : ""}`}
            onClick={() => setWbTab("profile")}
          >
            Well Profile
          </button>
          <button
            type="button"
            id="excfg-wb-tab-casing"
            role="tab"
            aria-selected={wbTab === "casing"}
            className={`excfg-subtab${wbTab === "casing" ? " is-active" : ""}`}
            onClick={() => setWbTab("casing")}
          >
            Casing &amp; Liner
          </button>
          <button
            type="button"
            id="excfg-wb-tab-perfs"
            role="tab"
            aria-selected={wbTab === "perfs"}
            className={`excfg-subtab${wbTab === "perfs" ? " is-active" : ""}`}
            onClick={() => setWbTab("perfs")}
          >
            Perforations (Workover)
          </button>
        </div>

        {wbTab === "profile" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Trajectory Profile</h3>
                <div className="excfg-pill-group" role="group" aria-label="Well profile type">
                  {(["Straight", "Build & Hold", "S-Type"] as WellProfileType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`excfg-pill-btn${wb.profileType === type ? " is-active" : ""}`}
                      onClick={() =>
                        setWb({
                          profileType: type,
                          autoCalcTvd: type !== "Straight",
                        })
                      }
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-wb-md"
                  label="Total Measured Depth (MD ft)"
                  value={wb.mdFt}
                  onChange={(mdFt) => setWb({ mdFt })}
                />
                <NumberField
                  id="excfg-wb-tvd"
                  label="True Vertical Depth (TVD ft)"
                  value={wb.autoCalcTvd ? metrics.calculatedTvdFt.toFixed(1) : wb.tvdFt}
                  onChange={(tvdFt) => setWb({ tvdFt, autoCalcTvd: false })}
                />
                <NumberField
                  id="excfg-wb-oh"
                  label="Open-Hole Diameter (in)"
                  value={wb.openHoleDiameterIn}
                  onChange={(openHoleDiameterIn) => setWb({ openHoleDiameterIn })}
                />
              </div>

              <ToggleRow
                id="excfg-wb-autotvd"
                label="Auto-Calculate TVD from Well Profile"
                hint="When ON, TVD is derived from MD, KOP, Build Rate, and Tangent/Drop angles."
                checked={wb.autoCalcTvd}
                onChange={(checked) =>
                  setWb({
                    autoCalcTvd: checked,
                    tvdFt: checked ? metrics.calculatedTvdFt.toFixed(1) : wb.tvdFt,
                  })
                }
              />

              {wb.profileType !== "Straight" && (
                <div className="excfg-form-grid-3">
                  <NumberField
                    id="excfg-wb-kop"
                    label="Kick-Off Point — KOP (ft)"
                    value={wb.kopFt}
                    onChange={(kopFt) => setWb({ kopFt })}
                  />
                  <NumberField
                    id="excfg-wb-bur"
                    label="Build Rate (deg / 100 ft)"
                    value={wb.buildRateDegPer100Ft}
                    onChange={(buildRateDegPer100Ft) => setWb({ buildRateDegPer100Ft })}
                  />
                  <NumberField
                    id="excfg-wb-tan-angle"
                    label="Tangent Angle (deg, max 90)"
                    value={wb.tangentAngleDeg}
                    onChange={(tangentAngleDeg) => setWb({ tangentAngleDeg })}
                  />
                  {wb.profileType === "S-Type" && (
                    <>
                      <NumberField
                        id="excfg-wb-tan-len"
                        label="Tangent Length (ft)"
                        value={wb.tangentLengthFt}
                        onChange={(tangentLengthFt) => setWb({ tangentLengthFt })}
                      />
                      <NumberField
                        id="excfg-wb-drop-rate"
                        label="Drop-Off Rate (deg / 100 ft)"
                        value={wb.dropOffRateDegPer100Ft}
                        onChange={(dropOffRateDegPer100Ft) => setWb({ dropOffRateDegPer100Ft })}
                      />
                      <NumberField
                        id="excfg-wb-drop-angle"
                        label="Final Drop Angle (deg)"
                        value={wb.dropAngleDeg}
                        onChange={(dropAngleDeg) => setWb({ dropAngleDeg })}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {wbTab === "casing" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Production / Intermediate Casing</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-csg-od"
                  label="Casing OD (in)"
                  value={wb.casing.odIn}
                  onChange={(odIn) => setWb({ casing: { ...wb.casing, odIn } })}
                />
                <NumberField
                  id="excfg-csg-id"
                  label="Casing ID (in)"
                  value={wb.casing.idIn}
                  onChange={(idIn) => setWb({ casing: { ...wb.casing, idIn } })}
                />
                <NumberField
                  id="excfg-csg-wt"
                  label="Casing Weight (lb/ft)"
                  value={wb.casing.weightLbFt}
                  onChange={(weightLbFt) => setWb({ casing: { ...wb.casing, weightLbFt } })}
                />
                <NumberField
                  id="excfg-csg-shoe-md"
                  label="Shoe Measured Depth (ft)"
                  value={wb.casing.shoeMdFt}
                  onChange={(shoeMdFt) => setWb({ casing: { ...wb.casing, shoeMdFt } })}
                />
                <NumberField
                  id="excfg-csg-shoe-tvd"
                  label="Shoe TVD (ft)"
                  value={wb.casing.shoeTvdFt}
                  onChange={(shoeTvdFt) => setWb({ casing: { ...wb.casing, shoeTvdFt } })}
                />
                <NumberField
                  id="excfg-csg-burst"
                  label="Burst Pressure (psi)"
                  value={wb.casing.burstPsi}
                  onChange={(burstPsi) => setWb({ casing: { ...wb.casing, burstPsi } })}
                />
                <NumberField
                  id="excfg-csg-collapse"
                  label="Collapse Pressure (psi)"
                  value={wb.casing.collapsePsi}
                  onChange={(collapsePsi) => setWb({ casing: { ...wb.casing, collapsePsi } })}
                />
                <NumberField
                  id="excfg-csg-tensile"
                  label="Tensile Strength (klbs)"
                  value={wb.casing.tensileKlbs}
                  onChange={(tensileKlbs) => setWb({ casing: { ...wb.casing, tensileKlbs } })}
                />
              </div>
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Liner Section (Optional)</h3>
              </div>
              <ToggleRow
                id="excfg-liner-enabled"
                label="Include Liner in Wellbore"
                hint="Enable for subsea/deepwell exercises with a suspended liner below casing shoe."
                checked={wb.liner.enabled}
                onChange={(enabled) => setWb({ liner: { ...wb.liner, enabled } })}
              />
              {wb.liner.enabled && (
                <div className="excfg-form-grid-3">
                  <NumberField
                    id="excfg-liner-od"
                    label="Liner OD (in)"
                    value={wb.liner.odIn}
                    onChange={(odIn) => setWb({ liner: { ...wb.liner, odIn } })}
                  />
                  <NumberField
                    id="excfg-liner-id"
                    label="Liner ID (in)"
                    value={wb.liner.idIn}
                    onChange={(idIn) => setWb({ liner: { ...wb.liner, idIn } })}
                  />
                  <NumberField
                    id="excfg-liner-wt"
                    label="Liner Weight (lb/ft)"
                    value={wb.liner.weightLbFt}
                    onChange={(weightLbFt) => setWb({ liner: { ...wb.liner, weightLbFt } })}
                  />
                  <NumberField
                    id="excfg-liner-top"
                    label="Liner Top MD (ft)"
                    value={wb.liner.topMdFt}
                    onChange={(topMdFt) => setWb({ liner: { ...wb.liner, topMdFt } })}
                  />
                  <NumberField
                    id="excfg-liner-shoe"
                    label="Liner Shoe MD (ft)"
                    value={wb.liner.shoeMdFt}
                    onChange={(shoeMdFt) => setWb({ liner: { ...wb.liner, shoeMdFt } })}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {wbTab === "perfs" && (
          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>Casing Perforations (Workover / DST)</h3>
            </div>
            <ToggleRow
              id="excfg-perfs-enabled"
              label="Casing Perforated"
              hint="Activate perforated interval for workover or drill stem testing scenarios."
              checked={wb.perforations.enabled}
              onChange={(enabled) => setWb({ perforations: { ...wb.perforations, enabled } })}
            />
            {wb.perforations.enabled && (
              <div className="excfg-form-grid">
                <NumberField
                  id="excfg-perfs-depth"
                  label="Depth of Perforations (MD ft)"
                  value={wb.perforations.depthFt}
                  onChange={(depthFt) => setWb({ perforations: { ...wb.perforations, depthFt } })}
                />
                <NumberField
                  id="excfg-perfs-len"
                  label="Length of Perforations (ft)"
                  value={wb.perforations.lengthFt}
                  onChange={(lengthFt) => setWb({ perforations: { ...wb.perforations, lengthFt } })}
                />
              </div>
            )}
          </div>
        )}
          </div>

          <div className="excfg-wb-viz-col">
            <WellboreDiagramPanel config={config} metrics={metrics} />
          </div>
        </div>
      </div>
    );
  }

  if (section === "tubulars") {
    const tub = config.tubulars;
    const setTub = (patch: Partial<typeof tub>) =>
      onChange((prev) => ({
        ...prev,
        tubulars: { ...prev.tubulars, ...patch },
      }));

    return (
      <div className="excfg-editor-body">
        <div className="excfg-metrics-strip" aria-label="Tubulars calculated summary">
          <MetricChip label="Bit TFA" value={`${metrics.tfaSqIn.toFixed(4)} in²`} />
          <MetricChip label="Internal DS Vol" value={`${metrics.internalDsVolBbl.toFixed(2)} bbl`} />
          <MetricChip label="Steel Displ." value={`${metrics.steelDisplacementBbl.toFixed(2)} bbl`} />
          <MetricChip label="Buoyancy Factor" value={metrics.buoyancyFactor.toFixed(4)} />
          <MetricChip label="Hook Load" value={`${metrics.hookLoadKip.toFixed(1)} kip`} />
        </div>

        <div className="excfg-subtabs" role="tablist" aria-label="Tubulars sub-sections">
          <button
            type="button"
            id="excfg-tub-tab-string"
            role="tab"
            aria-selected={tubTab === "string"}
            className={`excfg-subtab${tubTab === "string" ? " is-active" : ""}`}
            onClick={() => setTubTab("string")}
          >
            Drillstring &amp; Mode
          </button>
          <button
            type="button"
            id="excfg-tub-tab-bit"
            role="tab"
            aria-selected={tubTab === "bit"}
            className={`excfg-subtab${tubTab === "bit" ? " is-active" : ""}`}
            onClick={() => setTubTab("bit")}
          >
            Bit &amp; Float Valve
          </button>
        </div>

        {tubTab === "string" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>String Mode &amp; Initial Position</h3>
                <div className="excfg-pill-group">
                  {(["Drillstring", "Tubing", "Casing String"] as TubularMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`excfg-pill-btn${tub.mode === m ? " is-active" : ""}`}
                      onClick={() => setTub({ mode: m })}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="excfg-form-grid">
                <NumberField
                  id="excfg-tub-init-len"
                  label="Initial Length Run In (ft)"
                  value={tub.initialLengthRunInFt}
                  onChange={(initialLengthRunInFt) => setTub({ initialLengthRunInFt })}
                />
                <NumberField
                  id="excfg-tub-stands-racked"
                  label="Stands Racked in Derrick"
                  value={tub.standsRacked}
                  onChange={(standsRacked) => setTub({ standsRacked })}
                />
              </div>
            </div>

            {tub.mode === "Drillstring" && (
              <>
                <div className="excfg-section-card">
                  <div className="excfg-card-head">
                    <h3>Drill Pipe 1 (Upper String)</h3>
                  </div>
                  <div className="excfg-form-grid-3">
                    <NumberField
                      id="excfg-dp1-od"
                      label="OD (in)"
                      value={tub.drillPipe1.odIn}
                      onChange={(odIn) => setTub({ drillPipe1: { ...tub.drillPipe1, odIn } })}
                    />
                    <NumberField
                      id="excfg-dp1-id"
                      label="ID (in)"
                      value={tub.drillPipe1.idIn}
                      onChange={(idIn) => setTub({ drillPipe1: { ...tub.drillPipe1, idIn } })}
                    />
                    <NumberField
                      id="excfg-dp1-wt"
                      label="Weight (lb/ft)"
                      value={tub.drillPipe1.weightLbFt}
                      onChange={(weightLbFt) =>
                        setTub({ drillPipe1: { ...tub.drillPipe1, weightLbFt } })
                      }
                    />
                    <NumberField
                      id="excfg-dp1-len"
                      label="Length Run In (ft)"
                      value={tub.drillPipe1.lengthFt}
                      onChange={(lengthFt) =>
                        setTub({ drillPipe1: { ...tub.drillPipe1, lengthFt } })
                      }
                    />
                    <NumberField
                      id="excfg-dp1-tensile"
                      label="Tensile Strength (klbs)"
                      value={tub.drillPipe1.tensileKlbs}
                      onChange={(tensileKlbs) =>
                        setTub({ drillPipe1: { ...tub.drillPipe1, tensileKlbs } })
                      }
                    />
                    <NumberField
                      id="excfg-dp1-torque"
                      label="Max Torque (ft-lb)"
                      value={tub.drillPipe1.maxTorqueFtLb}
                      onChange={(maxTorqueFtLb) =>
                        setTub({ drillPipe1: { ...tub.drillPipe1, maxTorqueFtLb } })
                      }
                    />
                    <NumberField
                      id="excfg-dp1-joints"
                      label="Total Available Joints"
                      value={tub.drillPipe1.totalJoints}
                      onChange={(totalJoints) =>
                        setTub({ drillPipe1: { ...tub.drillPipe1, totalJoints } })
                      }
                    />
                  </div>
                </div>

                <div className="excfg-section-card">
                  <div className="excfg-card-head">
                    <h3>Heavy Weight Drill Pipe (HWDP) &amp; Drill Collars</h3>
                  </div>
                  <div className="excfg-form-grid-3">
                    <NumberField
                      id="excfg-hwdp-od"
                      label="HWDP OD (in)"
                      value={tub.hwdp.odIn}
                      onChange={(odIn) => setTub({ hwdp: { ...tub.hwdp, odIn } })}
                    />
                    <NumberField
                      id="excfg-hwdp-id"
                      label="HWDP ID (in)"
                      value={tub.hwdp.idIn}
                      onChange={(idIn) => setTub({ hwdp: { ...tub.hwdp, idIn } })}
                    />
                    <NumberField
                      id="excfg-hwdp-joints"
                      label="HWDP Joints (30 ft/jt)"
                      value={tub.hwdp.joints}
                      onChange={(joints) => setTub({ hwdp: { ...tub.hwdp, joints } })}
                    />
                    <NumberField
                      id="excfg-dc1-od"
                      label="Drill Collar 1 OD (in)"
                      value={tub.drillCollar1.odIn}
                      onChange={(odIn) =>
                        setTub({ drillCollar1: { ...tub.drillCollar1, odIn } })
                      }
                    />
                    <NumberField
                      id="excfg-dc1-id"
                      label="Drill Collar 1 ID (in)"
                      value={tub.drillCollar1.idIn}
                      onChange={(idIn) =>
                        setTub({ drillCollar1: { ...tub.drillCollar1, idIn } })
                      }
                    />
                    <NumberField
                      id="excfg-dc1-joints"
                      label="DC1 Joints (30 ft/jt)"
                      value={tub.drillCollar1.joints}
                      onChange={(joints) =>
                        setTub({ drillCollar1: { ...tub.drillCollar1, joints } })
                      }
                    />
                  </div>

                  <ToggleRow
                    id="excfg-dp2-enabled"
                    label="Enable Secondary Drill Pipe (DP2)"
                    checked={tub.drillPipe2.enabled}
                    onChange={(enabled) =>
                      setTub({ drillPipe2: { ...tub.drillPipe2, enabled } })
                    }
                  />
                  {tub.drillPipe2.enabled && (
                    <div className="excfg-form-grid-3">
                      <NumberField
                        id="excfg-dp2-od"
                        label="DP2 OD (in)"
                        value={tub.drillPipe2.odIn}
                        onChange={(odIn) => setTub({ drillPipe2: { ...tub.drillPipe2, odIn } })}
                      />
                      <NumberField
                        id="excfg-dp2-id"
                        label="DP2 ID (in)"
                        value={tub.drillPipe2.idIn}
                        onChange={(idIn) => setTub({ drillPipe2: { ...tub.drillPipe2, idIn } })}
                      />
                      <NumberField
                        id="excfg-dp2-len"
                        label="DP2 Length (ft)"
                        value={tub.drillPipe2.lengthFt}
                        onChange={(lengthFt) =>
                          setTub({ drillPipe2: { ...tub.drillPipe2, lengthFt } })
                        }
                      />
                    </div>
                  )}

                  <ToggleRow
                    id="excfg-dc2-enabled"
                    label="Enable Secondary Drill Collar (DC2)"
                    checked={tub.drillCollar2.enabled}
                    onChange={(enabled) =>
                      setTub({ drillCollar2: { ...tub.drillCollar2, enabled } })
                    }
                  />
                  {tub.drillCollar2.enabled && (
                    <div className="excfg-form-grid-3">
                      <NumberField
                        id="excfg-dc2-od"
                        label="DC2 OD (in)"
                        value={tub.drillCollar2.odIn}
                        onChange={(odIn) =>
                          setTub({ drillCollar2: { ...tub.drillCollar2, odIn } })
                        }
                      />
                      <NumberField
                        id="excfg-dc2-id"
                        label="DC2 ID (in)"
                        value={tub.drillCollar2.idIn}
                        onChange={(idIn) =>
                          setTub({ drillCollar2: { ...tub.drillCollar2, idIn } })
                        }
                      />
                      <NumberField
                        id="excfg-dc2-joints"
                        label="DC2 Joints (30 ft/jt)"
                        value={tub.drillCollar2.joints}
                        onChange={(joints) =>
                          setTub({ drillCollar2: { ...tub.drillCollar2, joints } })
                        }
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {tub.mode === "Tubing" && (
              <div className="excfg-section-card">
                <div className="excfg-card-head">
                  <h3>Workover Tubing &amp; Downhole Equipment</h3>
                </div>
                <div className="excfg-form-grid-3">
                  <NumberField
                    id="excfg-wo-od"
                    label="Tubing OD (in)"
                    value={tub.workover.tubingOdIn}
                    onChange={(tubingOdIn) => setTub({ workover: { ...tub.workover, tubingOdIn } })}
                  />
                  <NumberField
                    id="excfg-wo-id"
                    label="Tubing ID (in)"
                    value={tub.workover.tubingIdIn}
                    onChange={(tubingIdIn) => setTub({ workover: { ...tub.workover, tubingIdIn } })}
                  />
                  <NumberField
                    id="excfg-wo-wt"
                    label="Tubing Weight (lb/ft)"
                    value={tub.workover.tubingWeightLbFt}
                    onChange={(tubingWeightLbFt) =>
                      setTub({ workover: { ...tub.workover, tubingWeightLbFt } })
                    }
                  />
                  <NumberField
                    id="excfg-wo-packer"
                    label="Packer Height from End (ft)"
                    value={tub.workover.packerHeightFt}
                    onChange={(packerHeightFt) =>
                      setTub({ workover: { ...tub.workover, packerHeightFt } })
                    }
                  />
                  <NumberField
                    id="excfg-wo-plug"
                    label="Tubing Plug Height (ft)"
                    value={tub.workover.plugHeightFt}
                    onChange={(plugHeightFt) =>
                      setTub({ workover: { ...tub.workover, plugHeightFt } })
                    }
                  />
                  <NumberField
                    id="excfg-wo-sleeve"
                    label="Sliding Sleeve Height (ft)"
                    value={tub.workover.slidingSleeveHeightFt}
                    onChange={(slidingSleeveHeightFt) =>
                      setTub({ workover: { ...tub.workover, slidingSleeveHeightFt } })
                    }
                  />
                </div>
              </div>
            )}

            {tub.mode === "Casing String" && (
              <div className="excfg-section-card">
                <div className="excfg-card-head">
                  <h3>Casing Running String Setup</h3>
                </div>
                <div className="excfg-form-grid-3">
                  <NumberField
                    id="excfg-crun-od"
                    label="Casing OD (in)"
                    value={tub.casingRun.odIn}
                    onChange={(odIn) => setTub({ casingRun: { ...tub.casingRun, odIn } })}
                  />
                  <NumberField
                    id="excfg-crun-id"
                    label="Casing ID (in)"
                    value={tub.casingRun.idIn}
                    onChange={(idIn) => setTub({ casingRun: { ...tub.casingRun, idIn } })}
                  />
                  <NumberField
                    id="excfg-crun-wt"
                    label="Weight per 40 ft (lb)"
                    value={tub.casingRun.weightLb40Ft}
                    onChange={(weightLb40Ft) =>
                      setTub({ casingRun: { ...tub.casingRun, weightLb40Ft } })
                    }
                  />
                </div>
                <ToggleRow
                  id="excfg-crun-float"
                  label="Float Collar Fitted"
                  checked={tub.casingRun.floatCollarFitted}
                  onChange={(floatCollarFitted) =>
                    setTub({ casingRun: { ...tub.casingRun, floatCollarFitted } })
                  }
                />
              </div>
            )}
          </div>
        )}

        {tubTab === "bit" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Drill String Float Valve</h3>
              </div>
              <div className="excfg-pill-group">
                {(["Not Fitted", "Non-Ported", "Ported"] as FloatValveMode[]).map((fv) => (
                  <button
                    key={fv}
                    type="button"
                    className={`excfg-pill-btn${tub.floatValve === fv ? " is-active" : ""}`}
                    onClick={() => setTub({ floatValve: fv })}
                  >
                    {fv}
                  </button>
                ))}
              </div>
              <p className="excfg-inline-note">
                {tub.floatValve === "Non-Ported"
                  ? "DS3 Ch. 16: Non-ported float valve blocks backflow so SIDPP reads 0 psi on shut-in; student must bump pump to determine true SIDPP."
                  : tub.floatValve === "Ported"
                  ? "Ported float valve permits pressure communication above the bit for direct SIDPP reading."
                  : "No float valve installed — standard U-tube pressure reading on drill pipe gauge."}
              </p>
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Bit Data &amp; Nozzles (1/32 in)</h3>
              </div>
              <div className="excfg-form-grid-3">
                <div className="field-group">
                  <label htmlFor="excfg-bit-iadc" className="field-label">
                    IADC Bit Code
                  </label>
                  <select
                    id="excfg-bit-iadc"
                    className="dash-select"
                    value={tub.bit.iadcCode}
                    onChange={(e) =>
                      setTub({ bit: { ...tub.bit, iadcCode: e.target.value as IadcBitCode } })
                    }
                  >
                    {IADC_CODES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
                <NumberField
                  id="excfg-bit-size"
                  label="Bit Size (in)"
                  value={tub.bit.sizeIn}
                  onChange={(sizeIn) => setTub({ bit: { ...tub.bit, sizeIn } })}
                />
                <NumberField
                  id="excfg-bit-age"
                  label="Bit Age (hours, max 50)"
                  value={tub.bit.ageHours}
                  onChange={(ageHours) => setTub({ bit: { ...tub.bit, ageHours } })}
                />
                <div className="field-group">
                  <label htmlFor="excfg-bit-bearing" className="field-label">
                    Bearing Type
                  </label>
                  <select
                    id="excfg-bit-bearing"
                    className="dash-select"
                    value={tub.bit.bearingType}
                    onChange={(e) =>
                      setTub({ bit: { ...tub.bit, bearingType: e.target.value as BearingType } })
                    }
                  >
                    <option value="Unsealed">Unsealed</option>
                    <option value="Sealed">Sealed</option>
                    <option value="Journal">Journal</option>
                  </select>
                </div>
                <NumberField
                  id="excfg-bit-coeff"
                  label="Nozzle Discharge Coeff."
                  value={tub.bit.nozzleCoeff}
                  onChange={(nozzleCoeff) => setTub({ bit: { ...tub.bit, nozzleCoeff } })}
                />
              </div>

              <div className="excfg-form-grid-4">
                {[0, 1, 2, 3].map((idx) => (
                  <NumberField
                    key={idx}
                    id={`excfg-bit-noz-${idx + 1}`}
                    label={`Nozzle ${idx + 1} (/32 in)`}
                    value={tub.bit.nozzles32nd[idx]}
                    onChange={(val) => {
                      const next = [...tub.bit.nozzles32nd] as [string, string, string, string];
                      next[idx] = val;
                      setTub({ bit: { ...tub.bit, nozzles32nd: next } });
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === "formation") {
    const fm = config.formation;
    const setFm = (patch: Partial<typeof fm>) =>
      onChange((prev) => ({
        ...prev,
        formation: { ...prev.formation, ...patch },
      }));

    const updateLayer = (id: string, patch: Partial<GeologyLayer>) => {
      const nextLayers = fm.geologyLayers.map((layer) => {
        if (patch.isLossZone && layer.id !== id) return { ...layer, isLossZone: false };
        if (patch.isReservoir && layer.id !== id) return { ...layer, isReservoir: false };
        return layer.id === id ? { ...layer, ...patch } : layer;
      });
      setFm({ geologyLayers: nextLayers });
    };

    const addLayer = () => {
      if (fm.geologyLayers.length >= 10) return;
      const last = fm.geologyLayers[fm.geologyLayers.length - 1];
      const nextDepth = (Number(last?.topDepthFt) || 0) + 500;
      const nextId = `geo-${Date.now()}`;
      setFm({
        geologyLayers: [
          ...fm.geologyLayers,
          {
            id: nextId,
            name: `Formation ${fm.geologyLayers.length + 1}`,
            topDepthFt: String(nextDepth),
            rockStrength: "50",
            abrasionFactor: "3",
            permeabilityMd: "20",
            pressureGradientPsiFt: "0.520",
            fluidType: "Water",
            isLossZone: false,
            isReservoir: false,
          },
        ],
      });
    };

    const removeLayer = (id: string) => {
      if (fm.geologyLayers.length <= 1) return;
      setFm({ geologyLayers: fm.geologyLayers.filter((l) => l.id !== id) });
    };

    const updateFailure = (id: string, patch: Partial<FailureItem>) => {
      setFm({
        failures: fm.failures.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      });
    };

    return (
      <div className="excfg-editor-body">
        <div className="excfg-metrics-strip" aria-label="Formation & kick summary">
          <MetricChip label="Hydrostatic BHP" value={`${Math.round(metrics.hydrostaticBhpPsi)} psi`} />
          <MetricChip label="Formation Press." value={`${Math.round(metrics.formationPressurePsi)} psi`} />
          <MetricChip label="MAASP @ Shoe" value={`${Math.round(metrics.maaspPsi)} psi`} />
          <MetricChip label="Est. Kill MW" value={`${metrics.estimatedKmwPpg.toFixed(2)} ppg`} />
          <MetricChip label="Active Failures" value={`${metrics.activeFailuresCount} / ${fm.failures.length}`} />
        </div>

        <div className="excfg-subtabs" role="tablist" aria-label="Formation sub-sections">
          <button
            type="button"
            id="excfg-fm-tab-geology"
            role="tab"
            aria-selected={formTab === "geology"}
            className={`excfg-subtab${formTab === "geology" ? " is-active" : ""}`}
            onClick={() => setFormTab("geology")}
          >
            Geology ({fm.geologyLayers.length}/10)
          </button>
          <button
            type="button"
            id="excfg-fm-tab-lot"
            role="tab"
            aria-selected={formTab === "lot"}
            className={`excfg-subtab${formTab === "lot" ? " is-active" : ""}`}
            onClick={() => setFormTab("lot")}
          >
            Shoe LOT &amp; Loss Zone
          </button>
          <button
            type="button"
            id="excfg-fm-tab-kick"
            role="tab"
            aria-selected={formTab === "kick"}
            className={`excfg-subtab${formTab === "kick" ? " is-active" : ""}`}
            onClick={() => setFormTab("kick")}
          >
            Reservoir &amp; Kick
          </button>
          <button
            type="button"
            id="excfg-fm-tab-failures"
            role="tab"
            aria-selected={formTab === "failures"}
            className={`excfg-subtab${formTab === "failures" ? " is-active" : ""}`}
            onClick={() => setFormTab("failures")}
          >
            Failures &amp; Rules
          </button>
        </div>

        {formTab === "geology" && (
          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>Formation Layers (DrillSIM-20 Summary of Geology)</h3>
              <button
                type="button"
                id="excfg-geo-add-btn"
                className="dash-btn-secondary"
                disabled={fm.geologyLayers.length >= 10}
                onClick={addLayer}
              >
                + Add Layer
              </button>
            </div>
            <div className="excfg-table-wrap">
              <table className="excfg-geo-table">
                <thead>
                  <tr>
                    <th>Layer</th>
                    <th>Top (ft)</th>
                    <th>Fluid</th>
                    <th>Strength</th>
                    <th>Abrasion</th>
                    <th>Perm (mD)</th>
                    <th>Grad (psi/ft)</th>
                    <th title="Loss Zone">Loss</th>
                    <th title="Reservoir / Kick Zone">Resv</th>
                    <th aria-label="Remove" />
                  </tr>
                </thead>
                <tbody>
                  {fm.geologyLayers.map((layer) => (
                    <tr key={layer.id}>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input is-wide"
                          value={layer.name}
                          onChange={(e) => updateLayer(layer.id, { name: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input"
                          value={layer.topDepthFt}
                          onChange={(e) => updateLayer(layer.id, { topDepthFt: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          className="excfg-table-select"
                          value={layer.fluidType}
                          onChange={(e) =>
                            updateLayer(layer.id, {
                              fluidType: e.target.value as FormationFluidType,
                            })
                          }
                        >
                          <option value="Water">Water</option>
                          <option value="Oil">Oil</option>
                          <option value="Gas">Gas</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input is-sm"
                          value={layer.rockStrength}
                          onChange={(e) => updateLayer(layer.id, { rockStrength: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input is-sm"
                          value={layer.abrasionFactor}
                          onChange={(e) =>
                            updateLayer(layer.id, { abrasionFactor: e.target.value })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input is-sm"
                          value={layer.permeabilityMd}
                          onChange={(e) =>
                            updateLayer(layer.id, { permeabilityMd: e.target.value })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="excfg-table-input"
                          value={layer.pressureGradientPsiFt}
                          onChange={(e) =>
                            updateLayer(layer.id, { pressureGradientPsiFt: e.target.value })
                          }
                        />
                      </td>
                      <td className="excfg-table-center">
                        <input
                          type="radio"
                          name="excfg-loss-zone"
                          checked={layer.isLossZone}
                          onChange={() => updateLayer(layer.id, { isLossZone: true })}
                        />
                      </td>
                      <td className="excfg-table-center">
                        <input
                          type="radio"
                          name="excfg-resv-zone"
                          checked={layer.isReservoir}
                          onChange={() => updateLayer(layer.id, { isReservoir: true })}
                        />
                      </td>
                      <td className="excfg-table-center">
                        <button
                          type="button"
                          className="excfg-row-del-btn"
                          disabled={fm.geologyLayers.length <= 1}
                          onClick={() => removeLayer(layer.id)}
                          aria-label={`Remove ${layer.name}`}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {formTab === "lot" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Casing Shoe Leak-Off Test (Absorption / Fracture)</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-lot-leakoff"
                  label="Leak-Off / Absorption Grad (ppg)"
                  value={fm.shoeLot.leakOffGradientPpg}
                  onChange={(leakOffGradientPpg) =>
                    setFm({ shoeLot: { ...fm.shoeLot, leakOffGradientPpg } })
                  }
                />
                <NumberField
                  id="excfg-lot-rupture"
                  label="Rupture / Fracture Grad (ppg)"
                  value={fm.shoeLot.ruptureGradientPpg}
                  onChange={(ruptureGradientPpg) =>
                    setFm({ shoeLot: { ...fm.shoeLot, ruptureGradientPpg } })
                  }
                />
                <NumberField
                  id="excfg-lot-prop"
                  label="Propagation Gradient (ppg)"
                  value={fm.shoeLot.propagationGradientPpg}
                  onChange={(propagationGradientPpg) =>
                    setFm({ shoeLot: { ...fm.shoeLot, propagationGradientPpg } })
                  }
                />
              </div>
              <ToggleRow
                id="excfg-lot-inhibit"
                label="Fracture Inhibit"
                hint="When ON, casing shoe leak-off and fracture are prevented."
                checked={fm.shoeLot.fractureInhibit}
                onChange={(fractureInhibit) =>
                  setFm({ shoeLot: { ...fm.shoeLot, fractureInhibit } })
                }
              />
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Formation Loss Zone</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-loss-partial"
                  label="Partial Loss Gradient (ppg)"
                  value={fm.lossZone.partialLossGradientPpg}
                  onChange={(partialLossGradientPpg) =>
                    setFm({ lossZone: { ...fm.lossZone, partialLossGradientPpg } })
                  }
                />
                <NumberField
                  id="excfg-loss-total"
                  label="Total Loss Gradient (ppg)"
                  value={fm.lossZone.totalLossGradientPpg}
                  onChange={(totalLossGradientPpg) =>
                    setFm({ lossZone: { ...fm.lossZone, totalLossGradientPpg } })
                  }
                />
                <NumberField
                  id="excfg-loss-prop"
                  label="Loss Propagation Grad (ppg)"
                  value={fm.lossZone.propagationGradientPpg}
                  onChange={(propagationGradientPpg) =>
                    setFm({ lossZone: { ...fm.lossZone, propagationGradientPpg } })
                  }
                />
              </div>
              <ToggleRow
                id="excfg-loss-inhibit"
                label="Loss Inhibit"
                hint="Prevent fluid loss and rupture in the designated loss zone."
                checked={fm.lossZone.lossInhibit}
                onChange={(lossInhibit) =>
                  setFm({ lossZone: { ...fm.lossZone, lossInhibit } })
                }
              />
            </div>
          </div>
        )}

        {formTab === "kick" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Kick Scenario Mode</h3>
                <div className="excfg-pill-group">
                  {(
                    [
                      "Drilling Into Kick",
                      "Quick Pre-Set Kick",
                      "Swabbing Exercise",
                    ] as KickMode[]
                  ).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`excfg-pill-btn${fm.kickSetup.mode === mode ? " is-active" : ""}`}
                      onClick={() => setFm({ kickSetup: { ...fm.kickSetup, mode } })}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-kick-pore"
                  label="Pore Pressure Equiv. (ppg)"
                  value={fm.kickSetup.porePressurePpg}
                  onChange={(porePressurePpg) =>
                    setFm({ kickSetup: { ...fm.kickSetup, porePressurePpg } })
                  }
                />
                <div className="field-group">
                  <label htmlFor="excfg-kick-influx" className="field-label">
                    Influx Fluid Type
                  </label>
                  <select
                    id="excfg-kick-influx"
                    className="dash-select"
                    value={fm.kickSetup.influxType}
                    onChange={(e) =>
                      setFm({
                        kickSetup: {
                          ...fm.kickSetup,
                          influxType: e.target.value as InfluxTypeOption,
                        },
                      })
                    }
                  >
                    <option value="Gas Kick">Gas Kick</option>
                    <option value="Oil Influx">Oil Influx</option>
                    <option value="Saltwater">Saltwater</option>
                  </select>
                </div>
                <NumberField
                  id="excfg-kick-intensity"
                  label="Underbalance / Intensity (psi)"
                  value={fm.kickSetup.kickIntensityPsi}
                  onChange={(kickIntensityPsi) =>
                    setFm({ kickSetup: { ...fm.kickSetup, kickIntensityPsi } })
                  }
                />
              </div>

              {fm.kickSetup.mode === "Quick Pre-Set Kick" && (
                <div className="excfg-form-grid-4">
                  <NumberField
                    id="excfg-kick-depth"
                    label="Kick Depth (ft)"
                    value={fm.kickSetup.kickDepthFt}
                    onChange={(kickDepthFt) =>
                      setFm({ kickSetup: { ...fm.kickSetup, kickDepthFt } })
                    }
                  />
                  <NumberField
                    id="excfg-kick-vol"
                    label="Initial Kick Vol (bbl)"
                    value={fm.kickSetup.kickVolumeBbl}
                    onChange={(kickVolumeBbl) =>
                      setFm({ kickSetup: { ...fm.kickSetup, kickVolumeBbl } })
                    }
                  />
                  <NumberField
                    id="excfg-kick-sidpp"
                    label="Initial SIDPP (psi)"
                    value={fm.kickSetup.sidppPsi}
                    onChange={(sidppPsi) =>
                      setFm({ kickSetup: { ...fm.kickSetup, sidppPsi } })
                    }
                  />
                  <NumberField
                    id="excfg-kick-sicp"
                    label="Initial SICP (psi)"
                    value={fm.kickSetup.sicpPsi}
                    onChange={(sicpPsi) =>
                      setFm({ kickSetup: { ...fm.kickSetup, sicpPsi } })
                    }
                  />
                </div>
              )}
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Reservoir &amp; Gas Migration Parameters</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-resv-geotherm"
                  label="Geothermal Grad (°F/100ft)"
                  value={fm.reservoir.geothermalGradientFPer100Ft}
                  onChange={(geothermalGradientFPer100Ft) =>
                    setFm({ reservoir: { ...fm.reservoir, geothermalGradientFPer100Ft } })
                  }
                />
                <NumberField
                  id="excfg-resv-surftemp"
                  label="Surface Temp (°F)"
                  value={fm.reservoir.surfaceTempF}
                  onChange={(surfaceTempF) =>
                    setFm({ reservoir: { ...fm.reservoir, surfaceTempF } })
                  }
                />
                <NumberField
                  id="excfg-resv-mltemp"
                  label="Mudline Temp (°F)"
                  value={fm.reservoir.mudlineTempF}
                  onChange={(mudlineTempF) =>
                    setFm({ reservoir: { ...fm.reservoir, mudlineTempF } })
                  }
                />
                <NumberField
                  id="excfg-resv-annmig"
                  label="Annulus Gas Migration (ft/hr)"
                  value={fm.reservoir.annulusMigrationRateFtHr}
                  onChange={(annulusMigrationRateFtHr) =>
                    setFm({ reservoir: { ...fm.reservoir, annulusMigrationRateFtHr } })
                  }
                />
                <NumberField
                  id="excfg-resv-dpmig"
                  label="Drillpipe Gas Migration (ft/hr)"
                  value={fm.reservoir.drillpipeMigrationRateFtHr}
                  onChange={(drillpipeMigrationRateFtHr) =>
                    setFm({ reservoir: { ...fm.reservoir, drillpipeMigrationRateFtHr } })
                  }
                />
                <NumberField
                  id="excfg-resv-bullhead"
                  label="Bullhead Diff. Press (psi)"
                  value={fm.reservoir.bullheadDiffPsi}
                  onChange={(bullheadDiffPsi) =>
                    setFm({ reservoir: { ...fm.reservoir, bullheadDiffPsi } })
                  }
                />
                <NumberField
                  id="excfg-resv-gasd"
                  label="Gas Density (ppg)"
                  value={fm.reservoir.gasDensityPpg}
                  onChange={(gasDensityPpg) =>
                    setFm({ reservoir: { ...fm.reservoir, gasDensityPpg } })
                  }
                />
                <NumberField
                  id="excfg-resv-oild"
                  label="Oil Density (ppg)"
                  value={fm.reservoir.oilDensityPpg}
                  onChange={(oilDensityPpg) =>
                    setFm({ reservoir: { ...fm.reservoir, oilDensityPpg } })
                  }
                />
                <NumberField
                  id="excfg-resv-waterd"
                  label="Saltwater Density (ppg)"
                  value={fm.reservoir.waterDensityPpg}
                  onChange={(waterDensityPpg) =>
                    setFm({ reservoir: { ...fm.reservoir, waterDensityPpg } })
                  }
                />
              </div>
              <ToggleRow
                id="excfg-resv-kick-inhibit"
                label="Kick Inhibit"
                hint="Block all formation influxes regardless of underbalance."
                checked={fm.reservoir.kickInhibit}
                onChange={(kickInhibit) =>
                  setFm({ reservoir: { ...fm.reservoir, kickInhibit } })
                }
              />
              <ToggleRow
                id="excfg-resv-single-bubble"
                label="Secondary Kick Inhibit (Single Bubble Mode)"
                hint="ON matches DS3 single bubble model; OFF enables multiple kick slugs like DrillSIM-20."
                checked={fm.reservoir.secondaryKickInhibit}
                onChange={(secondaryKickInhibit) =>
                  setFm({ reservoir: { ...fm.reservoir, secondaryKickInhibit } })
                }
              />
            </div>
          </div>
        )}

        {formTab === "failures" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Exercise Realism &amp; Rules</h3>
              </div>
              <div className="excfg-form-grid">
                <div className="field-group">
                  <label htmlFor="excfg-rule-method" className="field-label">
                    Target Well Control Method
                  </label>
                  <select
                    id="excfg-rule-method"
                    className="dash-select"
                    value={fm.exerciseRules.targetMethod}
                    onChange={(e) =>
                      setFm({
                        exerciseRules: {
                          ...fm.exerciseRules,
                          targetMethod: e.target.value as TargetControlMethod,
                        },
                      })
                    }
                  >
                    <option value="Open / Free">Open / Free</option>
                    <option value="Driller's Method">Driller&apos;s Method</option>
                    <option value="Wait & Weight">Wait &amp; Weight</option>
                    <option value="Volumetric">Volumetric</option>
                  </select>
                </div>
                <div className="field-group">
                  <label htmlFor="excfg-rule-speed" className="field-label">
                    Default Simulation Speed
                  </label>
                  <select
                    id="excfg-rule-speed"
                    className="dash-select"
                    value={fm.exerciseRules.simulationSpeed}
                    onChange={(e) =>
                      setFm({
                        exerciseRules: {
                          ...fm.exerciseRules,
                          simulationSpeed: e.target.value as "1x" | "2x" | "5x" | "10x",
                        },
                      })
                    }
                  >
                    <option value="1x">1x (Real Time)</option>
                    <option value="2x">2x Speed</option>
                    <option value="5x">5x Speed</option>
                    <option value="10x">10x Speed</option>
                  </select>
                </div>
              </div>
              <ToggleRow
                id="excfg-rule-lag"
                label="Choke Pressure Lag Time"
                hint="Enable realistic delay between choke adjustment and drillpipe pressure gauge response."
                checked={fm.exerciseRules.lagTimeEnabled}
                onChange={(lagTimeEnabled) =>
                  setFm({ exerciseRules: { ...fm.exerciseRules, lagTimeEnabled } })
                }
              />
              <ToggleRow
                id="excfg-rule-show-kick"
                label="Show Kick Bubble in Down Hole Graphics"
                hint="OFF hides gas bubble from student view for blind well-control training."
                checked={fm.exerciseRules.showKickInDownhole}
                onChange={(showKickInDownhole) =>
                  setFm({ exerciseRules: { ...fm.exerciseRules, showKickInDownhole } })
                }
              />
              <ToggleRow
                id="excfg-rule-show-bhp"
                label="Show Borehole Pressures (BHP / ECD / Shoe)"
                checked={fm.exerciseRules.showBoreholePressures}
                onChange={(showBoreholePressures) =>
                  setFm({ exerciseRules: { ...fm.exerciseRules, showBoreholePressures } })
                }
              />
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Scheduled Failures &amp; Malfunctions (DS3 + DrillSIM-20)</h3>
              </div>
              <div className="excfg-failure-grid">
                {fm.failures.map((item) => (
                  <div
                    key={item.id}
                    className={`excfg-failure-card${item.enabled ? " is-enabled" : ""}`}
                  >
                    <div className="excfg-failure-head">
                      <div>
                        <span className="excfg-failure-cat">{item.category}</span>
                        <h4>{item.label}</h4>
                      </div>
                      <label className="excfg-mini-check">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => updateFailure(item.id, { enabled: e.target.checked })}
                        />
                        <span>{item.enabled ? "Armed" : "Off"}</span>
                      </label>
                    </div>
                    {item.enabled && (
                      <div className="excfg-failure-controls">
                        <select
                          className="excfg-table-select"
                          value={item.triggerMode}
                          onChange={(e) =>
                            updateFailure(item.id, {
                              triggerMode: e.target.value as FailureTriggerMode,
                            })
                          }
                        >
                          <option value="Immediate">Immediate</option>
                          <option value="After Strokes">After Strokes</option>
                          <option value="After Seconds">After Seconds</option>
                          <option value="Random">Random</option>
                        </select>
                        <input
                          type="text"
                          className="excfg-table-input"
                          placeholder="Trigger val"
                          disabled={item.triggerMode === "Immediate"}
                          value={item.triggerValue}
                          onChange={(e) => updateFailure(item.id, { triggerValue: e.target.value })}
                        />
                        <input
                          type="text"
                          className="excfg-table-input is-sm"
                          placeholder="%"
                          value={item.severityPct}
                          onChange={(e) => updateFailure(item.id, { severityPct: e.target.value })}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === "fluid") {
    const fl = config.fluid;
    const setFl = (patch: Partial<typeof fl>) =>
      onChange((prev) => ({
        ...prev,
        fluid: { ...prev.fluid, ...patch },
      }));

    return (
      <div className="excfg-editor-body">
        <div className="excfg-metrics-strip" aria-label="Fluid system calculated summary">
          <MetricChip label="Surface Pipe Vol" value={`${metrics.surfaceLinesVolBbl.toFixed(2)} bbl`} />
          <MetricChip
            label="Surface to Bit"
            value={`${metrics.surfaceToBitVolBbl.toFixed(1)} bbl (${metrics.surfaceToBitStk} stk)`}
          />
          <MetricChip
            label="Total Active System"
            value={`${metrics.totalActiveSystemVolBbl.toFixed(1)} bbl`}
          />
          <MetricChip label="Active MW" value={`${fl.activeSystem.mudWeightPpg} ppg`} />
          <MetricChip label="Reserve / Kill MW" value={`${fl.reserveSystem.mudWeightPpg} ppg`} />
        </div>

        <div className="excfg-subtabs" role="tablist" aria-label="Fluid sub-sections">
          <button
            type="button"
            id="excfg-fl-tab-tanks"
            role="tab"
            aria-selected={fluidTab === "tanks"}
            className={`excfg-subtab${fluidTab === "tanks" ? " is-active" : ""}`}
            onClick={() => setFluidTab("tanks")}
          >
            Active &amp; Reserve Tanks
          </button>
          <button
            type="button"
            id="excfg-fl-tab-solids"
            role="tab"
            aria-selected={fluidTab === "solids"}
            className={`excfg-subtab${fluidTab === "solids" ? " is-active" : ""}`}
            onClick={() => setFluidTab("solids")}
          >
            Solids Control &amp; SCV
          </button>
          <button
            type="button"
            id="excfg-fl-tab-lines"
            role="tab"
            aria-selected={fluidTab === "lines"}
            className={`excfg-subtab${fluidTab === "lines" ? " is-active" : ""}`}
            onClick={() => setFluidTab("lines")}
          >
            Surface Lines &amp; Trip/Strip
          </button>
        </div>

        {fluidTab === "tanks" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Active Mud System &amp; Rheology</h3>
                <div className="excfg-pill-group">
                  {(["Bingham Plastic", "Power Law"] as RheologyModel[]).map((rm) => (
                    <button
                      key={rm}
                      type="button"
                      className={`excfg-pill-btn${fl.activeSystem.rheologyModel === rm ? " is-active" : ""}`}
                      onClick={() =>
                        setFl({ activeSystem: { ...fl.activeSystem, rheologyModel: rm } })
                      }
                    >
                      {rm}
                    </button>
                  ))}
                </div>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-fl-mw"
                  label="Initial Mud Weight (ppg)"
                  value={fl.activeSystem.mudWeightPpg}
                  onChange={(mudWeightPpg) =>
                    setFl({ activeSystem: { ...fl.activeSystem, mudWeightPpg } })
                  }
                />
                <NumberField
                  id="excfg-fl-cap"
                  label="Active Pit Capacity (bbl)"
                  value={fl.activeSystem.pitCapacityBbl}
                  onChange={(pitCapacityBbl) =>
                    setFl({ activeSystem: { ...fl.activeSystem, pitCapacityBbl } })
                  }
                />
                <NumberField
                  id="excfg-fl-contents"
                  label="Active Pit Contents (bbl)"
                  value={fl.activeSystem.pitContentsBbl}
                  onChange={(pitContentsBbl) =>
                    setFl({ activeSystem: { ...fl.activeSystem, pitContentsBbl } })
                  }
                />
                <NumberField
                  id="excfg-fl-pv"
                  label="Plastic Viscosity — PV (cP)"
                  value={fl.activeSystem.plasticViscosityCp}
                  onChange={(plasticViscosityCp) =>
                    setFl({ activeSystem: { ...fl.activeSystem, plasticViscosityCp } })
                  }
                />
                <NumberField
                  id="excfg-fl-yp"
                  label="Yield Point — YP (lb/100ft²)"
                  value={fl.activeSystem.yieldPoint}
                  onChange={(yieldPoint) =>
                    setFl({ activeSystem: { ...fl.activeSystem, yieldPoint } })
                  }
                />
                <NumberField
                  id="excfg-fl-gel"
                  label="Initial Gel (lb/100ft²)"
                  value={fl.activeSystem.initialGel}
                  onChange={(initialGel) =>
                    setFl({ activeSystem: { ...fl.activeSystem, initialGel } })
                  }
                />
                <NumberField
                  id="excfg-fl-t600"
                  label="Viscometer θ600 Reading"
                  value={fl.activeSystem.theta600}
                  onChange={(theta600) =>
                    setFl({ activeSystem: { ...fl.activeSystem, theta600 } })
                  }
                />
                <NumberField
                  id="excfg-fl-t300"
                  label="Viscometer θ300 Reading"
                  value={fl.activeSystem.theta300}
                  onChange={(theta300) =>
                    setFl({ activeSystem: { ...fl.activeSystem, theta300 } })
                  }
                />
                <NumberField
                  id="excfg-fl-water"
                  label="Make-up Water Rate (bpm)"
                  value={fl.activeSystem.makeupWaterRateBpm}
                  onChange={(makeupWaterRateBpm) =>
                    setFl({ activeSystem: { ...fl.activeSystem, makeupWaterRateBpm } })
                  }
                />
                <NumberField
                  id="excfg-fl-solids"
                  label="Settled Solids (bbl)"
                  value={fl.activeSystem.settledSolidsBbl}
                  onChange={(settledSolidsBbl) =>
                    setFl({ activeSystem: { ...fl.activeSystem, settledSolidsBbl } })
                  }
                />
                {metrics.isSubsea && (
                  <NumberField
                    id="excfg-fl-swd"
                    label="Sea Water Density (ppg)"
                    value={fl.activeSystem.seaWaterDensityPpg}
                    onChange={(seaWaterDensityPpg) =>
                      setFl({ activeSystem: { ...fl.activeSystem, seaWaterDensityPpg } })
                    }
                  />
                )}
              </div>
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Reserve Mud System &amp; Kill Mud Preset</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-res-cap"
                  label="Reserve Pit Capacity (bbl)"
                  value={fl.reserveSystem.pitCapacityBbl}
                  onChange={(pitCapacityBbl) =>
                    setFl({ reserveSystem: { ...fl.reserveSystem, pitCapacityBbl } })
                  }
                />
                <NumberField
                  id="excfg-res-contents"
                  label="Reserve Pit Contents (bbl)"
                  value={fl.reserveSystem.pitContentsBbl}
                  onChange={(pitContentsBbl) =>
                    setFl({ reserveSystem: { ...fl.reserveSystem, pitContentsBbl } })
                  }
                />
                <NumberField
                  id="excfg-res-mw"
                  label="Reserve / Kill Mud Weight (ppg)"
                  value={fl.reserveSystem.mudWeightPpg}
                  onChange={(mudWeightPpg) =>
                    setFl({ reserveSystem: { ...fl.reserveSystem, mudWeightPpg } })
                  }
                />
              </div>
              <div className="excfg-color-row">
                <span className="field-label">Kill Mud Color (Downhole Tracking)</span>
                <div className="excfg-swatches">
                  {KILL_MUD_SWATCHES.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`excfg-swatch${fl.reserveSystem.killMudColor === color ? " is-active" : ""}`}
                      style={{ backgroundColor: color }}
                      aria-label={`Select color ${color}`}
                      onClick={() =>
                        setFl({ reserveSystem: { ...fl.reserveSystem, killMudColor: color } })
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {fluidTab === "solids" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Solids Control Equipment</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-sc-maxflow"
                  label="Return Line Max Flow (gpm)"
                  value={fl.solidsControl.returnLineMaxFlowGpm}
                  onChange={(returnLineMaxFlowGpm) =>
                    setFl({ solidsControl: { ...fl.solidsControl, returnLineMaxFlowGpm } })
                  }
                />
                <NumberField
                  id="excfg-sc-eff"
                  label="Solids Removal Efficiency (%)"
                  value={fl.solidsControl.efficiencyPct}
                  onChange={(efficiencyPct) =>
                    setFl({ solidsControl: { ...fl.solidsControl, efficiencyPct } })
                  }
                />
                <NumberField
                  id="excfg-sc-settled"
                  label="Settled Solids (%)"
                  value={fl.solidsControl.settledSolidsPct}
                  onChange={(settledSolidsPct) =>
                    setFl({ solidsControl: { ...fl.solidsControl, settledSolidsPct } })
                  }
                />
              </div>
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Surface Circulation Volume — SCV (DS3 Ch. 7)</h3>
              </div>
              <div className="excfg-form-grid">
                <NumberField
                  id="excfg-scv-flow"
                  label="Circ. via Flowline @ 100 SPM (bbl)"
                  value={fl.scv.flowlineAt100SpmBbl}
                  onChange={(flowlineAt100SpmBbl) =>
                    setFl({ scv: { ...fl.scv, flowlineAt100SpmBbl } })
                  }
                />
                <NumberField
                  id="excfg-scv-choke"
                  label="Circ. via Choke @ 40 SPM (bbl)"
                  value={fl.scv.chokeAt40SpmBbl}
                  onChange={(chokeAt40SpmBbl) => setFl({ scv: { ...fl.scv, chokeAt40SpmBbl } })}
                />
              </div>
              <p className="excfg-inline-note">
                Active pit drops proportionally by SCV while circulating and returns when pumps
                stop, so Real Kick Gain = Static Vol − Dynamic Vol − SCV.
              </p>
            </div>
          </div>
        )}

        {fluidTab === "lines" && (
          <div className="excfg-section-stack">
            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Surface Connections / Lines (DS3 &amp; DrillSIM-20)</h3>
              </div>
              <div className="excfg-form-grid-3">
                <NumberField
                  id="excfg-sl-sp-len"
                  label="Standpipe Length (ft)"
                  value={fl.surfaceLines.standpipeLengthFt}
                  onChange={(standpipeLengthFt) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, standpipeLengthFt } })
                  }
                />
                <NumberField
                  id="excfg-sl-sp-id"
                  label="Standpipe ID (in)"
                  value={fl.surfaceLines.standpipeIdIn}
                  onChange={(standpipeIdIn) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, standpipeIdIn } })
                  }
                />
                <NumberField
                  id="excfg-sl-hose-len"
                  label="Mud Hose Length (ft)"
                  value={fl.surfaceLines.hoseLengthFt}
                  onChange={(hoseLengthFt) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, hoseLengthFt } })
                  }
                />
                <NumberField
                  id="excfg-sl-hose-id"
                  label="Mud Hose ID (in)"
                  value={fl.surfaceLines.hoseIdIn}
                  onChange={(hoseIdIn) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, hoseIdIn } })
                  }
                />
                <NumberField
                  id="excfg-sl-swivel-len"
                  label="Swivel / TD Length (ft)"
                  value={fl.surfaceLines.swivelLengthFt}
                  onChange={(swivelLengthFt) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, swivelLengthFt } })
                  }
                />
                <NumberField
                  id="excfg-sl-swivel-id"
                  label="Swivel / TD ID (in)"
                  value={fl.surfaceLines.swivelIdIn}
                  onChange={(swivelIdIn) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, swivelIdIn } })
                  }
                />
                <NumberField
                  id="excfg-sl-kelly-len"
                  label="Kelly Length (ft)"
                  value={fl.surfaceLines.kellyLengthFt}
                  onChange={(kellyLengthFt) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, kellyLengthFt } })
                  }
                />
                <NumberField
                  id="excfg-sl-kelly-id"
                  label="Kelly ID (in)"
                  value={fl.surfaceLines.kellyIdIn}
                  onChange={(kellyIdIn) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, kellyIdIn } })
                  }
                />
                <NumberField
                  id="excfg-sl-pump-len"
                  label="Pump-to-Standpipe Len (ft)"
                  value={fl.surfaceLines.pumpLineLengthFt}
                  onChange={(pumpLineLengthFt) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, pumpLineLengthFt } })
                  }
                />
                <NumberField
                  id="excfg-sl-pump-id"
                  label="Pump-to-Standpipe ID (in)"
                  value={fl.surfaceLines.pumpLineIdIn}
                  onChange={(pumpLineIdIn) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, pumpLineIdIn } })
                  }
                />
                <NumberField
                  id="excfg-sl-override"
                  label="Manual Surface Vol Override (bbl)"
                  placeholder="Auto"
                  value={fl.surfaceLines.overrideSurfacePipeVolBbl}
                  onChange={(overrideSurfacePipeVolBbl) =>
                    setFl({ surfaceLines: { ...fl.surfaceLines, overrideSurfacePipeVolBbl } })
                  }
                />
              </div>
            </div>

            <div className="excfg-section-card">
              <div className="excfg-card-head">
                <h3>Trip Tank &amp; Strip Tank Initial State</h3>
              </div>
              <div className="excfg-form-grid-4">
                <NumberField
                  id="excfg-tt-cap"
                  label="Trip Tank Cap (bbl)"
                  value={fl.tripAndStrip.tripTankCapacityBbl}
                  onChange={(tripTankCapacityBbl) =>
                    setFl({ tripAndStrip: { ...fl.tripAndStrip, tripTankCapacityBbl } })
                  }
                />
                <NumberField
                  id="excfg-tt-init"
                  label="Trip Tank Initial (bbl)"
                  value={fl.tripAndStrip.tripTankInitialBbl}
                  onChange={(tripTankInitialBbl) =>
                    setFl({ tripAndStrip: { ...fl.tripAndStrip, tripTankInitialBbl } })
                  }
                />
                <NumberField
                  id="excfg-st-cap"
                  label="Strip Tank Cap (bbl)"
                  value={fl.tripAndStrip.stripTankCapacityBbl}
                  onChange={(stripTankCapacityBbl) =>
                    setFl({ tripAndStrip: { ...fl.tripAndStrip, stripTankCapacityBbl } })
                  }
                />
                <NumberField
                  id="excfg-st-init"
                  label="Strip Tank Initial (bbl)"
                  value={fl.tripAndStrip.stripTankInitialBbl}
                  onChange={(stripTankInitialBbl) =>
                    setFl({ tripAndStrip: { ...fl.tripAndStrip, stripTankInitialBbl } })
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // section === "equipment"
  const eq = config.equipment;
  const setEq = (patch: Partial<typeof eq>) =>
    onChange((prev) => ({
      ...prev,
      equipment: { ...prev.equipment, ...patch },
    }));

  const updatePump = (key: "mp1" | "mp2" | "mp3", patch: Partial<MudPumpSpec>) => {
    setEq({
      pumps: {
        ...eq.pumps,
        [key]: { ...eq.pumps[key], ...patch },
      },
    });
  };

  return (
    <div className="excfg-editor-body">
      <div className="excfg-metrics-strip" aria-label="Rig equipment calculated summary">
        <MetricChip label="MP1 Output" value={`${metrics.mp1OutputBblStk.toFixed(4)} bbl/stk`} />
        <MetricChip label="MP2 Output" value={`${metrics.mp2OutputBblStk.toFixed(4)} bbl/stk`} />
        <MetricChip label="Max Static Press." value={`${Math.round(metrics.maxStaticEquipmentPsi)} psi`} />
        <MetricChip label="Acc Precharge" value={`${eq.accumulator.prechargePsi} psi`} />
        <MetricChip label="Initial Shut-In" value={eq.initialLineUp.shutInType} />
      </div>

      <div className="excfg-subtabs" role="tablist" aria-label="Rig equipment sub-sections">
        <button
          type="button"
          id="excfg-eq-tab-pumps"
          role="tab"
          aria-selected={eqTab === "pumps"}
          className={`excfg-subtab${eqTab === "pumps" ? " is-active" : ""}`}
          onClick={() => setEqTab("pumps")}
        >
          Mud Pumps (MP1–MP3)
        </button>
        <button
          type="button"
          id="excfg-eq-tab-bop"
          role="tab"
          aria-selected={eqTab === "bop"}
          className={`excfg-subtab${eqTab === "bop" ? " is-active" : ""}`}
          onClick={() => setEqTab("bop")}
        >
          BOP &amp; Accumulator
        </button>
        <button
          type="button"
          id="excfg-eq-tab-lineup"
          role="tab"
          aria-selected={eqTab === "lineup"}
          className={`excfg-subtab${eqTab === "lineup" ? " is-active" : ""}`}
          onClick={() => setEqTab("lineup")}
        >
          Hoisting &amp; Initial Line-Up
        </button>
      </div>

      {eqTab === "pumps" && (
        <div className="excfg-section-stack">
          {(["mp1", "mp2", "mp3"] as const).map((pumpKey) => {
            const pump = eq.pumps[pumpKey];
            const out = calcPumpOutputBblStk(pump);
            return (
              <div key={pumpKey} className="excfg-section-card">
                <div className="excfg-card-head">
                  <h3>
                    {pump.label}{" "}
                    <span className="excfg-inline-badge">{out.toFixed(4)} bbl/stk</span>
                  </h3>
                  <div className="excfg-pill-group">
                    {(["Triplex", "Duplex"] as PumpType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`excfg-pill-btn${pump.type === t ? " is-active" : ""}`}
                        onClick={() => updatePump(pumpKey, { type: t })}
                      >
                        {t}
                      </button>
                    ))}
                    {pumpKey === "mp3" && (
                      <label className="excfg-mini-check">
                        <input
                          type="checkbox"
                          checked={pump.enabled}
                          onChange={(e) => updatePump(pumpKey, { enabled: e.target.checked })}
                        />
                        <span>Enabled (Booster)</span>
                      </label>
                    )}
                  </div>
                </div>
                {(pumpKey !== "mp3" || pump.enabled) && (
                  <div className="excfg-form-grid-4">
                    <NumberField
                      id={`excfg-${pumpKey}-liner`}
                      label="Liner Dia (in)"
                      value={pump.linerDiaIn}
                      onChange={(linerDiaIn) => updatePump(pumpKey, { linerDiaIn })}
                    />
                    <NumberField
                      id={`excfg-${pumpKey}-stroke`}
                      label="Stroke Len (in)"
                      value={pump.strokeLengthIn}
                      onChange={(strokeLengthIn) => updatePump(pumpKey, { strokeLengthIn })}
                    />
                    {pump.type === "Duplex" && (
                      <NumberField
                        id={`excfg-${pumpKey}-rod`}
                        label="Rod Dia (in)"
                        value={pump.rodDiaIn}
                        onChange={(rodDiaIn) => updatePump(pumpKey, { rodDiaIn })}
                      />
                    )}
                    <NumberField
                      id={`excfg-${pumpKey}-eff`}
                      label="Efficiency (%)"
                      value={pump.efficiencyPct}
                      onChange={(efficiencyPct) => updatePump(pumpKey, { efficiencyPct })}
                    />
                    <NumberField
                      id={`excfg-${pumpKey}-maxp`}
                      label="Max Press (psi)"
                      value={pump.maxPressurePsi}
                      onChange={(maxPressurePsi) => updatePump(pumpKey, { maxPressurePsi })}
                    />
                    <NumberField
                      id={`excfg-${pumpKey}-maxspm`}
                      label="Max SPM"
                      value={pump.maxSpm}
                      onChange={(maxSpm) => updatePump(pumpKey, { maxSpm })}
                    />
                    <NumberField
                      id={`excfg-${pumpKey}-rv`}
                      label="Relief Valve (psi)"
                      value={pump.reliefValvePsi}
                      onChange={(reliefValvePsi) => updatePump(pumpKey, { reliefValvePsi })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {eqTab === "bop" && (
        <div className="excfg-section-stack">
          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>BOP Stack &amp; Choke Limits</h3>
            </div>
            <div className="excfg-form-grid-3">
              <NumberField
                id="excfg-bop-test"
                label="BOP Test Pressure (psi)"
                value={eq.bopStack.testPressurePsi}
                onChange={(testPressurePsi) =>
                  setEq({ bopStack: { ...eq.bopStack, testPressurePsi } })
                }
              />
              <NumberField
                id="excfg-bop-df"
                label="Casing Design Factor"
                value={eq.bopStack.casingDesignFactor}
                onChange={(casingDesignFactor) =>
                  setEq({ bopStack: { ...eq.bopStack, casingDesignFactor } })
                }
              />
              <NumberField
                id="excfg-bop-choke-coeff"
                label="Choke 1 & 2 Coeff."
                value={eq.bopStack.chokeCoeff}
                onChange={(chokeCoeff) => setEq({ bopStack: { ...eq.bopStack, chokeCoeff } })}
              />
              <NumberField
                id="excfg-bop-ann-c"
                label="Annular Vol to Close (gal)"
                value={eq.bopStack.annularCloseGal}
                onChange={(annularCloseGal) =>
                  setEq({ bopStack: { ...eq.bopStack, annularCloseGal } })
                }
              />
              <NumberField
                id="excfg-bop-ram-c"
                label="Pipe Ram Close Vol (gal)"
                value={eq.bopStack.upperRamCloseGal}
                onChange={(upperRamCloseGal) =>
                  setEq({ bopStack: { ...eq.bopStack, upperRamCloseGal } })
                }
              />
              <NumberField
                id="excfg-bop-hcr-c"
                label="HCR / Kill Valve Close (gal)"
                value={eq.bopStack.hcrCloseGal}
                onChange={(hcrCloseGal) => setEq({ bopStack: { ...eq.bopStack, hcrCloseGal } })}
              />
              <NumberField
                id="excfg-bop-choke-ff-psi"
                label="Choke Line Friction Loss (psi)"
                value={config.chokeLineFrictionPsi}
                onChange={(chokeLineFrictionPsi) =>
                  onChange((prev) => ({ ...prev, chokeLineFrictionPsi }))
                }
              />
            </div>
          </div>

          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>Accumulator Unit Sizing</h3>
            </div>
            <div className="excfg-form-grid-4">
              <NumberField
                id="excfg-acc-vol"
                label="Total Volume (gal)"
                value={eq.accumulator.totalVolumeGal}
                onChange={(totalVolumeGal) =>
                  setEq({ accumulator: { ...eq.accumulator, totalVolumeGal } })
                }
              />
              <NumberField
                id="excfg-acc-pre"
                label="Precharge (psi)"
                value={eq.accumulator.prechargePsi}
                onChange={(prechargePsi) =>
                  setEq({ accumulator: { ...eq.accumulator, prechargePsi } })
                }
              />
              <NumberField
                id="excfg-acc-in"
                label="Pump In (psi)"
                value={eq.accumulator.pumpInPsi}
                onChange={(pumpInPsi) =>
                  setEq({ accumulator: { ...eq.accumulator, pumpInPsi } })
                }
              />
              <NumberField
                id="excfg-acc-out"
                label="Pump Out (psi)"
                value={eq.accumulator.pumpOutPsi}
                onChange={(pumpOutPsi) =>
                  setEq({ accumulator: { ...eq.accumulator, pumpOutPsi } })
                }
              />
              <NumberField
                id="excfg-acc-low"
                label="Low Acc Alarm (psi)"
                value={eq.accumulator.lowAccAlarmPsi}
                onChange={(lowAccAlarmPsi) =>
                  setEq({ accumulator: { ...eq.accumulator, lowAccAlarmPsi } })
                }
              />
              <NumberField
                id="excfg-acc-oil"
                label="Max Oil Vol (gal)"
                value={eq.accumulator.maxOilVolumeGal}
                onChange={(maxOilVolumeGal) =>
                  setEq({ accumulator: { ...eq.accumulator, maxOilVolumeGal } })
                }
              />
              <NumberField
                id="excfg-acc-pout"
                label="Pump Output (gpm)"
                value={eq.accumulator.pumpOutputGpm}
                onChange={(pumpOutputGpm) =>
                  setEq({ accumulator: { ...eq.accumulator, pumpOutputGpm } })
                }
              />
              <NumberField
                id="excfg-acc-act"
                label="Actuator Flow (gpm)"
                value={eq.accumulator.actuatorFlowRateGpm}
                onChange={(actuatorFlowRateGpm) =>
                  setEq({ accumulator: { ...eq.accumulator, actuatorFlowRateGpm } })
                }
              />
            </div>
          </div>
        </div>
      )}

      {eqTab === "lineup" && (
        <div className="excfg-section-stack">
          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>Hoisting &amp; Power System Limits</h3>
            </div>
            <div className="excfg-form-grid-3">
              <div className="field-group">
                <label htmlFor="excfg-hp-lines" className="field-label">
                  Hoisting Lines Strung
                </label>
                <select
                  id="excfg-hp-lines"
                  className="dash-select"
                  value={eq.hoistingAndPower.hoistLines}
                  onChange={(e) =>
                    setEq({
                      hoistingAndPower: {
                        ...eq.hoistingAndPower,
                        hoistLines: e.target.value as "8" | "10" | "12" | "14",
                      },
                    })
                  }
                >
                  <option value="8">8 Lines</option>
                  <option value="10">10 Lines</option>
                  <option value="12">12 Lines</option>
                  <option value="14">14 Lines</option>
                </select>
              </div>
              <NumberField
                id="excfg-hp-derrick"
                label="Derrick Capacity (klbs)"
                value={eq.hoistingAndPower.derrickCapacityKlbs}
                onChange={(derrickCapacityKlbs) =>
                  setEq({ hoistingAndPower: { ...eq.hoistingAndPower, derrickCapacityKlbs } })
                }
              />
              <NumberField
                id="excfg-hp-break"
                label="Line Break Strength (klbs)"
                value={eq.hoistingAndPower.lineBreakStrengthKlbs}
                onChange={(lineBreakStrengthKlbs) =>
                  setEq({ hoistingAndPower: { ...eq.hoistingAndPower, lineBreakStrengthKlbs } })
                }
              />
              <NumberField
                id="excfg-hp-dw"
                label="Drawworks Max HP"
                value={eq.hoistingAndPower.drawworksMaxHp}
                onChange={(drawworksMaxHp) =>
                  setEq({ hoistingAndPower: { ...eq.hoistingAndPower, drawworksMaxHp } })
                }
              />
              <NumberField
                id="excfg-hp-torque"
                label="Rotary Max Torque (ft-lb)"
                value={eq.hoistingAndPower.rotaryMaxTorqueFtLb}
                onChange={(rotaryMaxTorqueFtLb) =>
                  setEq({ hoistingAndPower: { ...eq.hoistingAndPower, rotaryMaxTorqueFtLb } })
                }
              />
              <NumberField
                id="excfg-hp-scr"
                label="SCR Current Rating (A)"
                value={eq.hoistingAndPower.scrRatingAmps}
                onChange={(scrRatingAmps) =>
                  setEq({ hoistingAndPower: { ...eq.hoistingAndPower, scrRatingAmps } })
                }
              />
            </div>
          </div>

          <div className="excfg-section-card">
            <div className="excfg-card-head">
              <h3>Initial Equipment Line-Up (Start of Student Exercise)</h3>
            </div>
            <div className="excfg-form-grid-3">
              <div className="field-group">
                <label htmlFor="excfg-init-bop" className="field-label">
                  Initial BOP State
                </label>
                <select
                  id="excfg-init-bop"
                  className="dash-select"
                  value={eq.initialLineUp.bopState}
                  onChange={(e) =>
                    setEq({
                      initialLineUp: {
                        ...eq.initialLineUp,
                        bopState: e.target.value as
                          | "Open"
                          | "Annular Closed"
                          | "Upper Pipe Ram Closed",
                      },
                    })
                  }
                >
                  <option value="Open">Open</option>
                  <option value="Annular Closed">Annular Closed</option>
                  <option value="Upper Pipe Ram Closed">Upper Pipe Ram Closed</option>
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="excfg-init-shutin" className="field-label">
                  Shut-In Configuration
                </label>
                <select
                  id="excfg-init-shutin"
                  className="dash-select"
                  value={eq.initialLineUp.shutInType}
                  onChange={(e) =>
                    setEq({
                      initialLineUp: {
                        ...eq.initialLineUp,
                        shutInType: e.target.value as "Hard Shut-In" | "Soft Shut-In",
                      },
                    })
                  }
                >
                  <option value="Hard Shut-In">Hard Shut-In (Choke 0%)</option>
                  <option value="Soft Shut-In">Soft Shut-In (Choke 50%)</option>
                </select>
              </div>
              <NumberField
                id="excfg-init-choke"
                label="Remote Choke Initial (%)"
                value={eq.initialLineUp.remoteChokePosPct}
                onChange={(remoteChokePosPct) =>
                  setEq({ initialLineUp: { ...eq.initialLineUp, remoteChokePosPct } })
                }
              />
              <div className="field-group">
                <label htmlFor="excfg-init-route" className="field-label">
                  Standpipe / Choke Route
                </label>
                <select
                  id="excfg-init-route"
                  className="dash-select"
                  value={eq.initialLineUp.standpipeRoute}
                  onChange={(e) =>
                    setEq({
                      initialLineUp: {
                        ...eq.initialLineUp,
                        standpipeRoute: e.target.value as
                          | "Drillstring -> Flowline"
                          | "Drillstring -> Choke 1"
                          | "Kill Line -> Flowline",
                      },
                    })
                  }
                >
                  <option value="Drillstring -> Flowline">Drillstring -&gt; Flowline</option>
                  <option value="Drillstring -> Choke 1">Drillstring -&gt; Choke 1</option>
                  <option value="Kill Line -> Flowline">Kill Line -&gt; Flowline</option>
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="excfg-init-suction" className="field-label">
                  Pump Suction Source
                </label>
                <select
                  id="excfg-init-suction"
                  className="dash-select"
                  value={eq.initialLineUp.pumpSuctionSource}
                  onChange={(e) =>
                    setEq({
                      initialLineUp: {
                        ...eq.initialLineUp,
                        pumpSuctionSource: e.target.value as "Active Tank" | "Reserve Tank",
                      },
                    })
                  }
                >
                  <option value="Active Tank">Active Tank</option>
                  <option value="Reserve Tank">Reserve Tank</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
