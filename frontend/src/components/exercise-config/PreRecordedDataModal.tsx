import React, { useState } from "react";
import { createPortal } from "react-dom";
import type { ExerciseConfigData } from "./exerciseConfigTypes";
import type { ExerciseComputedMetrics } from "./exerciseConfigMath";

interface PreRecordedDataModalProps {
  open: boolean;
  config: ExerciseConfigData;
  metrics: ExerciseComputedMetrics;
  onClose: () => void;
}

export const PreRecordedDataModal: React.FC<PreRecordedDataModalProps> = ({
  open,
  config,
  metrics,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const stackLabel = metrics.isSubsea ? "SUBSEA STACK" : "SURFACE STACK";

  const volumeRows = [
    {
      label: "Surface Connections (Lines)",
      vol: metrics.surfaceLinesVolBbl,
      stk:
        metrics.mp1OutputBblStk > 0
          ? Math.ceil(metrics.surfaceLinesVolBbl / metrics.mp1OutputBblStk)
          : 0,
    },
    {
      label: "Internal Drill String",
      vol: metrics.internalDsVolBbl,
      stk:
        metrics.mp1OutputBblStk > 0
          ? Math.ceil(metrics.internalDsVolBbl / metrics.mp1OutputBblStk)
          : 0,
    },
    {
      label: "Surface to Bit (Lines + DS)",
      vol: metrics.surfaceToBitVolBbl,
      stk: metrics.surfaceToBitStk,
    },
    {
      label: "Bit to Shoe (Open Hole)",
      vol: metrics.bitToShoeVolBbl,
      stk: metrics.bitToShoeStk,
    },
    {
      label: "Bit to BOP (Total Annulus)",
      vol: metrics.bitToBopVolBbl,
      stk: metrics.bitToBopStk,
    },
    ...(metrics.isSubsea
      ? [
          {
            label: "Choke Line",
            vol: metrics.chokeLineVolBbl,
            stk: metrics.chokeLineStk,
          },
          {
            label: "Bit to Choke",
            vol: metrics.bitToChokeVolBbl,
            stk: metrics.bitToChokeStk,
          },
          {
            label: "Riser Annular",
            vol: metrics.riserAnnularVolBbl,
            stk:
              metrics.mp1OutputBblStk > 0
                ? Math.ceil(metrics.riserAnnularVolBbl / metrics.mp1OutputBblStk)
                : 0,
          },
        ]
      : []),
    {
      label: "Total Active Fluid System",
      vol: metrics.totalActiveSystemVolBbl,
      stk: metrics.totalActiveStk,
    },
  ];

  function handleCopy() {
    const lines = [
      `PRE-RECORDED DATA SHEET — ${stackLabel}`,
      `Exercise: ${config.exerciseName}`,
      `Unit System: ${config.unitSystem} | Rig: ${config.rigType || "Not Selected"}`,
      `MD: ${config.wellbore.mdFt} ft | TVD: ${metrics.calculatedTvdFt.toFixed(0)} ft | Shoe MD: ${config.wellbore.casing.shoeMdFt} ft`,
      `MW: ${config.fluid.activeSystem.mudWeightPpg} ppg | Leak-Off: ${config.formation.shoeLot.leakOffGradientPpg} ppg | Frac: ${config.formation.shoeLot.ruptureGradientPpg} ppg`,
      `MAASP: ${Math.round(metrics.maaspPsi)} psi | Max Casing: ${Math.round(metrics.maxCasingPressurePsi)} psi | Max BOP: ${Math.round(metrics.maxBopPressurePsi)} psi | Max Equip: ${Math.round(metrics.maxStaticEquipmentPsi)} psi`,
      `MP1 Output: ${metrics.mp1OutputBblStk.toFixed(4)} bbl/stk | MP2 Output: ${metrics.mp2OutputBblStk.toFixed(4)} bbl/stk`,
      "",
      "VOLUMES & STROKES:",
      ...volumeRows.map(
        (r) => `- ${r.label}: ${r.vol.toFixed(2)} bbl / ${r.stk} stk`
      ),
    ];
    navigator.clipboard?.writeText(lines.join("\n")).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return createPortal(
    <div
      className="excfg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excfg-prerecorded-title"
      onClick={onClose}
    >
      <div
        className="excfg-prerecorded-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="excfg-prerecorded-head">
          <div>
            <span className="excfg-failure-cat">PRE-RECORDED DATA — {stackLabel}</span>
            <h2 id="excfg-prerecorded-title">{config.exerciseName}</h2>
          </div>
          <button
            type="button"
            className="excfg-row-del-btn"
            aria-label="Close pre-recorded data sheet"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="excfg-prerecorded-body">
          <div className="excfg-sheet-grid">
            <div className="excfg-sheet-card">
              <h3>Well, Fluid &amp; LOT Data</h3>
              <dl className="excfg-sheet-dl">
                <div><dt>Rig Type</dt><dd>{config.rigType || "-"}</dd></div>
                <div><dt>Hoisting System</dt><dd>{config.kelly || "-"}</dd></div>
                <div><dt>Measured Depth (MD)</dt><dd>{config.wellbore.mdFt} ft</dd></div>
                <div><dt>True Vertical Depth (TVD)</dt><dd>{metrics.calculatedTvdFt.toFixed(0)} ft</dd></div>
                <div><dt>Shoe Depth (MD / TVD)</dt><dd>{config.wellbore.casing.shoeMdFt} / {config.wellbore.casing.shoeTvdFt} ft</dd></div>
                <div><dt>Mud Weight</dt><dd>{config.fluid.activeSystem.mudWeightPpg} ppg</dd></div>
                <div><dt>Leak-Off / Fracture</dt><dd>{config.formation.shoeLot.leakOffGradientPpg} / {config.formation.shoeLot.ruptureGradientPpg} ppg</dd></div>
                <div><dt>Bit TFA / Float Valve</dt><dd>{metrics.tfaSqIn.toFixed(4)} in² · {config.tubulars.floatValve}</dd></div>
              </dl>
            </div>

            <div className="excfg-sheet-card">
              <h3>Maximum Static Pressures</h3>
              <dl className="excfg-sheet-dl">
                <div><dt>MAASP</dt><dd className="is-highlight">{Math.round(metrics.maaspPsi)} psi</dd></div>
                <div><dt>Max Casing Pressure</dt><dd>{Math.round(metrics.maxCasingPressurePsi)} psi</dd></div>
                <div><dt>Max BOP Pressure</dt><dd>{Math.round(metrics.maxBopPressurePsi)} psi</dd></div>
                <div><dt>Max Equipment Pressure</dt><dd className="is-highlight">{Math.round(metrics.maxStaticEquipmentPsi)} psi</dd></div>
                <div><dt>Hydrostatic BHP</dt><dd>{Math.round(metrics.hydrostaticBhpPsi)} psi</dd></div>
                <div><dt>Formation Pressure</dt><dd>{Math.round(metrics.formationPressurePsi)} psi</dd></div>
                <div><dt>Estimated Kill MW</dt><dd>{metrics.estimatedKmwPpg.toFixed(2)} ppg</dd></div>
                <div><dt>Hook Load (Buoyed)</dt><dd>{metrics.hookLoadKip.toFixed(1)} kip</dd></div>
              </dl>
            </div>
          </div>

          <div className="excfg-sheet-card">
            <h3>Volumes &amp; Strokes (Based on MP1 = {metrics.mp1OutputBblStk.toFixed(4)} bbl/stk)</h3>
            <div className="excfg-table-wrap">
              <table className="excfg-geo-table">
                <thead>
                  <tr>
                    <th>Section</th>
                    <th>Volume (bbl)</th>
                    <th>Strokes (MP1)</th>
                  </tr>
                </thead>
                <tbody>
                  {volumeRows.map((row) => (
                    <tr key={row.label}>
                      <td>{row.label}</td>
                      <td>{row.vol.toFixed(2)}</td>
                      <td>{row.stk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="excfg-sheet-card">
            <h3>Mud Pumps</h3>
            <div className="excfg-table-wrap">
              <table className="excfg-geo-table">
                <thead>
                  <tr>
                    <th>Pump</th>
                    <th>Type</th>
                    <th>Liner × Stroke</th>
                    <th>Eff (%)</th>
                    <th>Output (bbl/stk)</th>
                    <th>Relief (psi)</th>
                  </tr>
                </thead>
                <tbody>
                  {(["mp1", "mp2", "mp3"] as const).map((k) => {
                    const p = config.equipment.pumps[k];
                    const out =
                      k === "mp1"
                        ? metrics.mp1OutputBblStk
                        : k === "mp2"
                        ? metrics.mp2OutputBblStk
                        : metrics.mp3OutputBblStk;
                    return (
                      <tr key={k}>
                        <td>{p.label} {!p.enabled && k === "mp3" ? "(Off)" : ""}</td>
                        <td>{p.type}</td>
                        <td>{p.linerDiaIn}&quot; × {p.strokeLengthIn}&quot;</td>
                        <td>{p.efficiencyPct}%</td>
                        <td>{out.toFixed(4)}</td>
                        <td>{p.reliefValvePsi}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="excfg-prerecorded-foot">
          <button
            type="button"
            id="excfg-prerecorded-copy-btn"
            className="dash-btn-secondary"
            onClick={handleCopy}
          >
            {copied ? "Copied to Clipboard" : "Copy Summary"}
          </button>
          <button
            type="button"
            id="excfg-prerecorded-close-btn"
            className="dash-btn-primary"
            onClick={onClose}
          >
            Close Sheet
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
