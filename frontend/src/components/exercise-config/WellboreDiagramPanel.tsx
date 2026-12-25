import React, { useMemo, useState } from "react";
import type { ExerciseConfigData } from "./exerciseConfigTypes";
import {
  computeWellTrajectory,
  toNum,
  type ExerciseComputedMetrics,
  type TrajectorySegment,
} from "./exerciseConfigMath";

interface WellboreDiagramPanelProps {
  config: ExerciseConfigData;
  metrics: ExerciseComputedMetrics;
}

interface MarginLabel {
  id: string;
  targetY: number;
  y: number;
  text: string;
  depthText: string;
  color: string;
}

function nudgeLabels(labels: MarginLabel[], minGap = 15, minY = 26, maxY = 414): MarginLabel[] {
  const sorted = [...labels].sort((a, b) => a.targetY - b.targetY).map((l) => ({ ...l, y: l.targetY }));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y - sorted[i - 1].y < minGap) {
      sorted[i].y = sorted[i - 1].y + minGap;
    }
  }
  if (sorted.length > 0 && sorted[sorted.length - 1].y > maxY) {
    sorted[sorted.length - 1].y = maxY;
    for (let i = sorted.length - 2; i >= 0; i--) {
      if (sorted[i + 1].y - sorted[i].y < minGap) {
        sorted[i].y = Math.max(minY, sorted[i + 1].y - minGap);
      }
    }
  }
  for (const item of sorted) {
    item.y = Math.min(maxY, Math.max(minY, item.y));
  }
  return sorted;
}

const SEGMENT_COLORS: Record<TrajectorySegment, string> = {
  vertical: "#f4631e",
  build: "#ef4444",
  tangent: "#38bdf8",
  drop: "#fbbf24",
  hold: "#22d3ee",
};

export const WellboreDiagramPanel: React.FC<WellboreDiagramPanelProps> = ({
  config,
  metrics,
}) => {
  const [depthScale, setDepthScale] = useState<"TVD" | "MD">("TVD");
  const [viewMode, setViewMode] = useState<"split" | "schematic" | "trajectory">("split");

  const traj = useMemo(() => computeWellTrajectory(config), [config]);

  const isSubsea = metrics.isSubsea;
  const maxScaleDepth = Math.max(
    100,
    depthScale === "TVD" ? traj.maxTvdFt : traj.maxMdFt
  );

  // Schematic coordinate mapping
  const schTopY = 28;
  const schBotY = 412;
  const schSpan = schBotY - schTopY;
  const toSchY = (depth: number) => {
    const ratio = Math.min(1, Math.max(0, depth / maxScaleDepth));
    return schTopY + ratio * schSpan;
  };
  const pickDepth = (pt?: { md: number; tvd: number }) =>
    pt ? (depthScale === "TVD" ? pt.tvd : pt.md) : 0;

  const cx = 104;
  const bopY = isSubsea && traj.keyPoints.bop ? toSchY(pickDepth(traj.keyPoints.bop)) : schTopY;
  const shoeY = toSchY(pickDepth(traj.keyPoints.shoe));
  const linerTopY =
    config.wellbore.liner.enabled && traj.keyPoints.linerTop
      ? toSchY(pickDepth(traj.keyPoints.linerTop))
      : 0;
  const linerShoeY =
    config.wellbore.liner.enabled && traj.keyPoints.linerShoe
      ? toSchY(pickDepth(traj.keyPoints.linerShoe))
      : 0;
  const tdY = toSchY(pickDepth(traj.keyPoints.td));
  const casedBottomY =
    config.wellbore.liner.enabled && linerShoeY > shoeY ? linerShoeY : shoeY;

  const bitMd = Math.min(
    traj.maxMdFt,
    Math.max(0, toNum(config.rkbToBitDepthFt, traj.maxMdFt))
  );
  const bitDepthScaled =
    depthScale === "TVD" && traj.maxMdFt > 0
      ? (bitMd / traj.maxMdFt) * traj.keyPoints.td.tvd
      : bitMd;
  const bitY = Math.max(schTopY + 12, Math.min(tdY, toSchY(bitDepthScaled)));

  const bhaLenFt =
    toNum(config.tubulars.hwdp.joints) * 30 +
    toNum(config.tubulars.drillCollar1.joints) * 30 +
    (config.tubulars.drillCollar2.enabled
      ? toNum(config.tubulars.drillCollar2.joints) * 30
      : 0);
  const bhaTopMd = Math.max(0, bitMd - bhaLenFt);
  const bhaTopScaled =
    depthScale === "TVD" && traj.maxMdFt > 0
      ? (bhaTopMd / traj.maxMdFt) * traj.keyPoints.td.tvd
      : bhaTopMd;
  const bhaTopY = Math.min(bitY - 6, Math.max(schTopY, toSchY(bhaTopScaled)));

  // Perforation darts (Workover)
  const perfEnabled = config.wellbore.perforations.enabled;
  const perfTopMd = Math.max(0, toNum(config.wellbore.perforations.depthFt));
  const perfBotMd = Math.min(
    traj.maxMdFt,
    perfTopMd + Math.max(20, toNum(config.wellbore.perforations.lengthFt, 40))
  );
  const perfScaleFactor =
    depthScale === "TVD" && traj.maxMdFt > 0 ? traj.keyPoints.td.tvd / traj.maxMdFt : 1;
  const perfTopY = toSchY(perfTopMd * perfScaleFactor);
  const perfBotY = Math.max(perfTopY + 10, toSchY(perfBotMd * perfScaleFactor));

  // Right-side schematic labels with automatic anti-overlap nudging
  const rightLabelsRaw: MarginLabel[] = [];
  if (isSubsea && traj.keyPoints.bop) {
    rightLabelsRaw.push({
      id: "bop",
      targetY: bopY,
      y: bopY,
      text: "BOP",
      depthText: `${Math.round(pickDepth(traj.keyPoints.bop))}`,
      color: "#ef4444",
    });
  }
  if (traj.keyPoints.kop) {
    const ky = toSchY(pickDepth(traj.keyPoints.kop));
    rightLabelsRaw.push({
      id: "kop",
      targetY: ky,
      y: ky,
      text: "KOP",
      depthText: `${Math.round(pickDepth(traj.keyPoints.kop))}`,
      color: "#fb923c",
    });
  }
  rightLabelsRaw.push({
    id: "shoe",
    targetY: shoeY,
    y: shoeY,
    text: "Shoe",
    depthText: `${Math.round(pickDepth(traj.keyPoints.shoe))}`,
    color: "#e5e7eb",
  });
  if (config.wellbore.liner.enabled && traj.keyPoints.linerShoe) {
    rightLabelsRaw.push({
      id: "liner",
      targetY: linerShoeY,
      y: linerShoeY,
      text: "Liner",
      depthText: `${Math.round(pickDepth(traj.keyPoints.linerShoe))}`,
      color: "#cbd5e1",
    });
  }
  if (traj.keyPoints.eob) {
    const ey = toSchY(pickDepth(traj.keyPoints.eob));
    rightLabelsRaw.push({
      id: "eob",
      targetY: ey,
      y: ey,
      text: "EOB",
      depthText: `${Math.round(pickDepth(traj.keyPoints.eob))}`,
      color: "#38bdf8",
    });
  }
  rightLabelsRaw.push({
    id: "td",
    targetY: tdY,
    y: tdY,
    text: "TD",
    depthText: `${Math.round(pickDepth(traj.keyPoints.td))}`,
    color: "#fb923c",
  });
  const rightLabels = nudgeLabels(rightLabelsRaw, 18, schTopY + 4, schBotY);

  // Open hole jagged wall path
  const openHoleWallLeft = useMemo(() => {
    const startY = Math.max(schTopY, casedBottomY);
    const pts: string[] = [];
    const step = 8;
    for (let y = startY; y <= tdY; y += step) {
      const jitter = Math.sin(y * 0.7) * 2.1 + Math.cos(y * 1.3) * 1.1;
      pts.push(`${(cx - 21 + jitter).toFixed(1)},${y.toFixed(1)}`);
    }
    pts.push(`${cx - 21},${tdY.toFixed(1)}`);
    return pts.join(" ");
  }, [casedBottomY, tdY]);

  const openHoleWallRight = useMemo(() => {
    const startY = Math.max(schTopY, casedBottomY);
    const pts: string[] = [];
    const step = 8;
    for (let y = startY; y <= tdY; y += step) {
      const jitter = Math.sin(y * 0.8 + 1.5) * 2.1 + Math.cos(y * 1.2) * 1.1;
      pts.push(`${(cx + 21 + jitter).toFixed(1)},${y.toFixed(1)}`);
    }
    pts.push(`${cx + 21},${tdY.toFixed(1)}`);
    return pts.join(" ");
  }, [casedBottomY, tdY]);

  // Trajectory plot coordinate mapping
  const plotLeft = 48;
  const plotRight = 258;
  const plotTop = 28;
  const plotBot = 400;
  const plotW = plotRight - plotLeft;
  const plotH = plotBot - plotTop;
  const vsAxisMax = Math.max(
    config.wellbore.profileType === "Straight" ? 500 : 200,
    traj.maxVsFt * 1.18
  );
  const tvdAxisMax = Math.max(100, traj.maxTvdFt * 1.04);
  const toPlotX = (vs: number) => plotLeft + (Math.max(0, vs) / vsAxisMax) * plotW;
  const toPlotY = (tvd: number) => plotTop + (Math.max(0, tvd) / tvdAxisMax) * plotH;

  // Split polyline paths by segment color
  const segmentPaths = useMemo(() => {
    const groups: { color: string; d: string }[] = [];
    for (let i = 1; i < traj.points.length; i++) {
      const p0 = traj.points[i - 1];
      const p1 = traj.points[i];
      const color = SEGMENT_COLORS[p1.segment];
      const segCmd = `L ${toPlotX(p1.vs).toFixed(1)} ${toPlotY(p1.tvd).toFixed(1)}`;
      if (groups.length > 0 && groups[groups.length - 1].color === color) {
        groups[groups.length - 1].d += ` ${segCmd}`;
      } else {
        groups.push({
          color,
          d: `M ${toPlotX(p0.vs).toFixed(1)} ${toPlotY(p0.tvd).toFixed(1)} ${segCmd}`,
        });
      }
    }
    return groups;
  }, [traj.points, vsAxisMax, tvdAxisMax]);

  const perfYPositions = useMemo(() => {
    if (!perfEnabled) return [];
    const arr: number[] = [];
    const count = 4;
    for (let i = 0; i < count; i++) {
      arr.push(perfTopY + ((perfBotY - perfTopY) * (i + 0.5)) / count);
    }
    return arr;
  }, [perfEnabled, perfTopY, perfBotY]);

  const gridTicksY = [0, 0.25, 0.5, 0.75, 1];
  const gridTicksX = [0, 0.5, 1];

  return (
    <div className="excfg-wb-viz-card" aria-label="Live Wellbore Visualization">
      <div className="excfg-wb-viz-head">
        <div>
          <h3>Live Wellbore Preview</h3>
          <span className="excfg-wb-viz-sub">
            {isSubsea ? "Subsea Stack" : "Surface Stack"} · {config.wellbore.profileType}
          </span>
        </div>

        <div className="excfg-pill-group" role="group" aria-label="Diagram layout mode">
          {(["split", "schematic", "trajectory"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              id={`excfg-wb-view-${mode}`}
              className={`excfg-pill-btn${viewMode === mode ? " is-active" : ""}`}
              onClick={() => setViewMode(mode)}
            >
              {mode === "split" ? "Both" : mode === "schematic" ? "Cross-Section" : "Trajectory"}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`excfg-wb-viz-panes${
          viewMode === "split" ? " is-split" : " is-single"
        }`}
      >
        {/* Pane A: Wellbore Cross-Section Schematic */}
        {(viewMode === "split" || viewMode === "schematic") && (
          <div className="excfg-wb-pane">
            <div className="excfg-wb-pane-title">
              <span>Wellbore Cross-Section ({depthScale})</span>
              {config.wellbore.liner.enabled && (
                <span className="excfg-wb-tag">w/ Liner</span>
              )}
            </div>

            <svg
              viewBox="0 0 240 440"
              className="excfg-wb-svg"
              role="img"
              aria-label="Live wellbore cross-section schematic"
            >
              <defs>
                <linearGradient id="wbRiserGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1e3a5f" />
                  <stop offset="50%" stopColor="#334155" />
                  <stop offset="100%" stopColor="#1e293b" />
                </linearGradient>
                <linearGradient id="wbMudGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#262626" />
                  <stop offset="50%" stopColor="#404040" />
                  <stop offset="100%" stopColor="#262626" />
                </linearGradient>
                <linearGradient id="wbPipeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#52525b" />
                  <stop offset="50%" stopColor="#a1a1aa" />
                  <stop offset="100%" stopColor="#52525b" />
                </linearGradient>
                <pattern
                  id="wbFormationHatch"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="8"
                    stroke="rgba(244, 99, 30, 0.14)"
                    strokeWidth="1.5"
                  />
                </pattern>
              </defs>

              {/* Background formation column */}
              <rect
                x="14"
                y={schTopY}
                width="148"
                height={Math.max(0, tdY - schTopY)}
                rx="3"
                fill="url(#wbFormationHatch)"
                opacity="0.7"
              />

              {/* Datum / Ground / Sea Level line */}
              <line
                x1="12"
                y1={schTopY}
                x2="164"
                y2={schTopY}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.2"
              />
              <text x="14" y={schTopY - 8} fill="#a8a29e" fontSize="9" fontWeight="600">
                0 ft {isSubsea ? "(RKB)" : "(GL)"}
              </text>

              {/* Subsea Marine Riser + Choke/Kill & Booster lines */}
              {isSubsea && bopY > schTopY + 2 && (
                <g>
                  {/* Seawater column backdrop */}
                  <rect
                    x="14"
                    y={schTopY}
                    width="148"
                    height={bopY - schTopY}
                    fill="rgba(59, 130, 246, 0.12)"
                  />
                  {/* Blue choke/kill & booster lines flanking riser */}
                  <rect
                    x={cx - 42}
                    y={schTopY}
                    width="5"
                    height={bopY - schTopY}
                    fill="#3b82f6"
                    opacity="0.9"
                  />
                  <rect
                    x={cx + 37}
                    y={schTopY}
                    width="5"
                    height={bopY - schTopY}
                    fill="#3b82f6"
                    opacity="0.9"
                  />
                  {/* Marine riser body */}
                  <rect
                    x={cx - 34}
                    y={schTopY}
                    width="68"
                    height={bopY - schTopY}
                    fill="url(#wbRiserGrad)"
                    stroke="#60a5fa"
                    strokeWidth="1"
                  />
                  {/* Seabed line */}
                  <line
                    x1="12"
                    y1={bopY}
                    x2="164"
                    y2={bopY}
                    stroke="#60a5fa"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  {/* Subsea BOP block */}
                  <rect
                    x={cx - 38}
                    y={bopY - 5}
                    width="76"
                    height="9"
                    rx="1.5"
                    fill="#ef4444"
                    stroke="#fca5a5"
                    strokeWidth="0.7"
                  />
                </g>
              )}

              {/* Surface BOP cap */}
              {!isSubsea && (
                <rect
                  x={cx - 34}
                  y={schTopY - 8}
                  width="68"
                  height="8"
                  rx="1.5"
                  fill="#ef4444"
                  stroke="#fca5a5"
                  strokeWidth="0.6"
                />
              )}

              {/* Casing cement sheath + steel body */}
              {shoeY > bopY && (
                <g>
                  {/* Cement sheath */}
                  <rect
                    x={cx - 31}
                    y={bopY}
                    width="62"
                    height={shoeY - bopY}
                    fill="#eab308"
                    opacity="0.22"
                  />
                  {/* Casing interior mud */}
                  <rect
                    x={cx - 26}
                    y={bopY}
                    width="52"
                    height={shoeY - bopY}
                    fill="url(#wbMudGrad)"
                    stroke="#d4d4d8"
                    strokeWidth="2.4"
                  />
                  {/* Casing shoe triangles */}
                  <polygon
                    points={`${cx - 26},${shoeY - 6} ${cx - 26},${shoeY} ${cx - 34},${shoeY}`}
                    fill="#f8fafc"
                  />
                  <polygon
                    points={`${cx + 26},${shoeY - 6} ${cx + 26},${shoeY} ${cx + 34},${shoeY}`}
                    fill="#f8fafc"
                  />
                </g>
              )}

              {/* Liner section (optional) */}
              {config.wellbore.liner.enabled && linerShoeY > linerTopY && (
                <g>
                  <rect
                    x={cx - 19}
                    y={linerTopY}
                    width="38"
                    height={linerShoeY - linerTopY}
                    fill="#1f2937"
                    stroke="#94a3b8"
                    strokeWidth="2"
                  />
                  {/* Liner hanger */}
                  <line
                    x1={cx - 25}
                    y1={linerTopY}
                    x2={cx + 25}
                    y2={linerTopY}
                    stroke="#fbbf24"
                    strokeWidth="2"
                  />
                  {/* Liner shoe triangles */}
                  <polygon
                    points={`${cx - 19},${linerShoeY - 5} ${cx - 19},${linerShoeY} ${cx - 25},${linerShoeY}`}
                    fill="#cbd5e1"
                  />
                  <polygon
                    points={`${cx + 19},${linerShoeY - 5} ${cx + 19},${linerShoeY} ${cx + 25},${linerShoeY}`}
                    fill="#cbd5e1"
                  />
                </g>
              )}

              {/* Open Hole section */}
              {tdY > casedBottomY + 2 && (
                <g>
                  <rect
                    x={cx - 21}
                    y={casedBottomY}
                    width="42"
                    height={tdY - casedBottomY}
                    fill="#262626"
                  />
                  <polyline
                    points={openHoleWallLeft}
                    fill="none"
                    stroke="#a8a29e"
                    strokeWidth="1.8"
                  />
                  <polyline
                    points={openHoleWallRight}
                    fill="none"
                    stroke="#a8a29e"
                    strokeWidth="1.8"
                  />
                  <line
                    x1={cx - 21}
                    y1={tdY}
                    x2={cx + 21}
                    y2={tdY}
                    stroke="#fb923c"
                    strokeWidth="2"
                  />
                </g>
              )}

              {/* Perforation Darts (Workover) */}
              {perfEnabled &&
                perfYPositions.map((py, i) => (
                  <g key={i}>
                    <polygon
                      points={`${cx - 25},${py - 2.5} ${cx - 25},${py + 2.5} ${cx - 43},${py}`}
                      fill="#f4631e"
                    />
                    <polygon
                      points={`${cx + 25},${py - 2.5} ${cx + 25},${py + 2.5} ${cx + 43},${py}`}
                      fill="#f4631e"
                    />
                  </g>
                ))}

              {/* Drillstring (DP + BHA + Bit) */}
              <g>
                <rect
                  x={cx - 4.5}
                  y={schTopY - 4}
                  width="9"
                  height={Math.max(4, bhaTopY - (schTopY - 4))}
                  fill="url(#wbPipeGrad)"
                />
                <rect
                  x={cx - 7.5}
                  y={bhaTopY}
                  width="15"
                  height={Math.max(4, bitY - bhaTopY)}
                  fill="url(#wbPipeGrad)"
                  stroke="#18181b"
                  strokeWidth="0.6"
                />
                {/* Drill bit */}
                <polygon
                  points={`${cx - 10},${bitY - 4} ${cx + 10},${bitY - 4} ${cx + 6},${bitY + 2} ${cx - 6},${bitY + 2}`}
                  fill="#f4631e"
                  stroke="#fff"
                  strokeWidth="0.5"
                />
              </g>

              {/* Left side Bit depth tag */}
              <line x1="12" y1={bitY} x2={cx - 12} y2={bitY} stroke="#f4631e" strokeWidth="0.9" strokeDasharray="3 2" />
              <text x="14" y={Math.max(schTopY + 11, bitY - 4)} fill="#fb923c" fontSize="8.5" fontWeight="700">
                Bit {Math.round(bitDepthScaled)}
              </text>

              {/* Right margin anti-overlapped depth labels */}
              {rightLabels.map((lbl) => (
                <g key={lbl.id}>
                  <line
                    x1="142"
                    y1={lbl.targetY}
                    x2="165"
                    y2={lbl.y}
                    stroke={lbl.color}
                    strokeWidth="0.9"
                    strokeDasharray="2 2"
                    opacity="0.85"
                  />
                  <circle cx="165" cy={lbl.y} r="2.2" fill={lbl.color} />
                  <text x="171" y={lbl.y + 3} fill={lbl.color} fontSize="8.8" fontWeight="700">
                    {lbl.text}
                  </text>
                  <text x="200" y={lbl.y + 3} fill="#d6d3d1" fontSize="8.6">
                    {lbl.depthText}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}

        {/* Pane B: Directional Trajectory Plot (TVD vs VS) */}
        {(viewMode === "split" || viewMode === "trajectory") && (
          <div className="excfg-wb-pane">
            <div className="excfg-wb-pane-title">
              <span>Trajectory (TVD vs VS)</span>
              {config.wellbore.profileType !== "Straight" && (
                <span className="excfg-wb-tag">
                  BUR {config.wellbore.buildRateDegPer100Ft}° · {config.wellbore.tangentAngleDeg}°
                </span>
              )}
            </div>

            <svg
              viewBox="0 0 280 440"
              className="excfg-wb-svg"
              role="img"
              aria-label="Directional trajectory plot TVD vs vertical section"
            >
              {/* Grid lines */}
              {gridTicksY.map((frac) => {
                const y = plotTop + frac * plotH;
                return (
                  <g key={`gy-${frac}`}>
                    <line
                      x1={plotLeft}
                      y1={y}
                      x2={plotRight}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={plotLeft - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="#a8a29e"
                      fontSize="8.5"
                    >
                      {Math.round(frac * tvdAxisMax)}
                    </text>
                  </g>
                );
              })}

              {gridTicksX.map((frac) => {
                const x = plotLeft + frac * plotW;
                return (
                  <g key={`gx-${frac}`}>
                    <line
                      x1={x}
                      y1={plotTop}
                      x2={x}
                      y2={plotBot}
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={x}
                      y={plotBot + 14}
                      textAnchor="middle"
                      fill="#a8a29e"
                      fontSize="8.5"
                    >
                      {Math.round(frac * vsAxisMax)}
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBot} stroke="#78716c" strokeWidth="1.2" />
              <line x1={plotLeft} y1={plotBot} x2={plotRight} y2={plotBot} stroke="#78716c" strokeWidth="1.2" />
              <text x={(plotLeft + plotRight) / 2} y={plotBot + 30} textAnchor="middle" fill="#a8a29e" fontSize="9" fontWeight="600">
                Vertical Section — VS (ft)
              </text>
              <text x={plotLeft} y={plotTop - 10} fill="#a8a29e" fontSize="9" fontWeight="600">
                TVD (ft)
              </text>

              {/* Segmented trajectory path */}
              {segmentPaths.map((seg, i) => (
                <path
                  key={i}
                  d={seg.d}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Key marker: KOP */}
              {traj.keyPoints.kop && (
                <g>
                  <circle
                    cx={toPlotX(traj.keyPoints.kop.vs)}
                    cy={toPlotY(traj.keyPoints.kop.tvd)}
                    r="3.5"
                    fill="#fb923c"
                    stroke="#141414"
                    strokeWidth="1"
                  />
                  <text
                    x={toPlotX(traj.keyPoints.kop.vs) + 8}
                    y={toPlotY(traj.keyPoints.kop.tvd) + 3}
                    fill="#fb923c"
                    fontSize="8.8"
                    fontWeight="700"
                  >
                    KOP {Math.round(traj.keyPoints.kop.md)} ft
                  </text>
                </g>
              )}

              {/* Key marker: BOP (Subsea) */}
              {traj.keyPoints.bop && (
                <g>
                  <circle
                    cx={toPlotX(traj.keyPoints.bop.vs)}
                    cy={toPlotY(traj.keyPoints.bop.tvd)}
                    r="3.5"
                    fill="#ef4444"
                    stroke="#141414"
                    strokeWidth="1"
                  />
                  <text
                    x={toPlotX(traj.keyPoints.bop.vs) + 8}
                    y={toPlotY(traj.keyPoints.bop.tvd) + 3}
                    fill="#fca5a5"
                    fontSize="8.6"
                    fontWeight="700"
                  >
                    BOP {Math.round(traj.keyPoints.bop.md)} ft
                  </text>
                </g>
              )}

              {/* Key marker: SHOE */}
              <g>
                <line
                  x1={plotLeft}
                  y1={toPlotY(traj.keyPoints.shoe.tvd)}
                  x2={toPlotX(traj.keyPoints.shoe.vs)}
                  y2={toPlotY(traj.keyPoints.shoe.tvd)}
                  stroke="rgba(255,255,255,0.3)"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={toPlotX(traj.keyPoints.shoe.vs)}
                  cy={toPlotY(traj.keyPoints.shoe.tvd)}
                  r="4"
                  fill="#ffffff"
                  stroke="#141414"
                  strokeWidth="1.2"
                />
                <text
                  x={Math.min(plotRight - 58, toPlotX(traj.keyPoints.shoe.vs) + 8)}
                  y={toPlotY(traj.keyPoints.shoe.tvd) - 5}
                  fill="#e5e7eb"
                  fontSize="8.6"
                  fontWeight="700"
                >
                  SHOE {Math.round(traj.keyPoints.shoe.md)}
                </text>
              </g>

              {/* Key marker: EOB */}
              {traj.keyPoints.eob && (
                <g>
                  <line
                    x1={plotLeft}
                    y1={toPlotY(traj.keyPoints.eob.tvd)}
                    x2={toPlotX(traj.keyPoints.eob.vs)}
                    y2={toPlotY(traj.keyPoints.eob.tvd)}
                    stroke="rgba(56,189,248,0.4)"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={toPlotX(traj.keyPoints.eob.vs)}
                    cy={toPlotY(traj.keyPoints.eob.tvd)}
                    r="4"
                    fill="#38bdf8"
                    stroke="#141414"
                    strokeWidth="1.2"
                  />
                  <text
                    x={Math.max(plotLeft + 6, toPlotX(traj.keyPoints.eob.vs) - 8)}
                    y={toPlotY(traj.keyPoints.eob.tvd) - 7}
                    textAnchor={toPlotX(traj.keyPoints.eob.vs) > plotLeft + 64 ? "end" : "start"}
                    fill="#38bdf8"
                    fontSize="8.6"
                    fontWeight="700"
                  >
                    EOB {Math.round(traj.keyPoints.eob.md)}
                  </text>
                </g>
              )}

              {/* Key marker: TD */}
              <g>
                <line
                  x1={toPlotX(traj.keyPoints.td.vs)}
                  y1={toPlotY(traj.keyPoints.td.tvd)}
                  x2={toPlotX(traj.keyPoints.td.vs)}
                  y2={plotBot}
                  stroke="rgba(244,99,30,0.45)"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={toPlotX(traj.keyPoints.td.vs)}
                  cy={toPlotY(traj.keyPoints.td.tvd)}
                  r="4.5"
                  fill="#f4631e"
                  stroke="#fff"
                  strokeWidth="1.2"
                />
                <text
                  x={
                    toPlotX(traj.keyPoints.td.vs) > plotRight - 64
                      ? toPlotX(traj.keyPoints.td.vs) - 8
                      : toPlotX(traj.keyPoints.td.vs) + 8
                  }
                  y={Math.min(plotBot - 6, toPlotY(traj.keyPoints.td.tvd) + 4)}
                  textAnchor={toPlotX(traj.keyPoints.td.vs) > plotRight - 64 ? "end" : "start"}
                  fill="#fb923c"
                  fontSize="8.8"
                  fontWeight="700"
                >
                  TD {Math.round(traj.keyPoints.td.md)}
                </text>
              </g>

              {/* Inline DS3 curve readout badge for directional wells */}
              {config.wellbore.profileType !== "Straight" && traj.buildRadiusFt > 0 && (
                <g transform="translate(132, 42)">
                  <rect
                    x="0"
                    y="0"
                    width="132"
                    height="44"
                    rx="6"
                    fill="rgba(20,20,20,0.88)"
                    stroke="rgba(244,99,30,0.35)"
                  />
                  <text x="8" y="15" fill="#fb923c" fontSize="8.2" fontWeight="700">
                    BUR {config.wellbore.buildRateDegPer100Ft}°/100ft
                  </text>
                  <text x="8" y="27" fill="#e5e7eb" fontSize="8.2">
                    Inc {config.wellbore.tangentAngleDeg}° · RC {Math.round(traj.buildRadiusFt)} ft
                  </text>
                  <text x="8" y="38" fill="#a8a29e" fontSize="7.8">
                    Slant {Math.round(traj.slantLengthFt)} ft
                  </text>
                </g>
              )}
            </svg>
          </div>
        )}
      </div>

      {/* DS3-style Footer Toggle & Summary */}
      <div className="excfg-wb-viz-foot">
        <div className="excfg-pill-group" role="group" aria-label="Depth scale toggle">
          {(["TVD", "MD"] as const).map((scale) => (
            <button
              key={scale}
              type="button"
              id={`excfg-wb-scale-${scale.toLowerCase()}`}
              className={`excfg-pill-btn${depthScale === scale ? " is-active" : ""}`}
              onClick={() => setDepthScale(scale)}
            >
              {scale}
            </button>
          ))}
        </div>

        <div className="excfg-wb-foot-stats">
          <span>MD <strong>{Math.round(traj.maxMdFt)}</strong> ft</span>
          <span>TVD <strong>{Math.round(traj.keyPoints.td.tvd)}</strong> ft</span>
          <span>VS <strong>{Math.round(traj.keyPoints.td.vs)}</strong> ft</span>
          {traj.buildRadiusFt > 0 && (
            <span>RC <strong>{Math.round(traj.buildRadiusFt)}</strong> ft</span>
          )}
        </div>
      </div>
    </div>
  );
};
