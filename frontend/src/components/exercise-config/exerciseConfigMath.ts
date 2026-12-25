import type {
  ExerciseConfigData,
  ExerciseSectionId,
  MudPumpSpec,
} from "./exerciseConfigTypes";

export function toNum(val: string | number | undefined | null, fallback = 0): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : fallback;
}

export function internalCapBblFt(idIn: number): number {
  if (idIn <= 0) return 0;
  return (idIn * idIn) / 1029.4147;
}

export function annularCapBblFt(boreIdIn: number, pipeOdIn: number): number {
  if (boreIdIn <= pipeOdIn || boreIdIn <= 0 || pipeOdIn < 0) return 0;
  return (boreIdIn * boreIdIn - pipeOdIn * pipeOdIn) / 1029.4147;
}

export function calcPumpOutputBblStk(pump: MudPumpSpec): number {
  const d = toNum(pump.linerDiaIn);
  const l = toNum(pump.strokeLengthIn);
  const r = toNum(pump.rodDiaIn);
  const eff = toNum(pump.efficiencyPct) / 100;
  if (d <= 0 || l <= 0 || eff <= 0) return 0;
  if (pump.type === "Duplex") {
    return Math.max(0, 0.000162 * l * (2 * d * d - r * r) * eff);
  }
  return Math.max(0, 0.000243 * d * d * l * eff);
}

export function lineIdToInches(value: string, unit: "in" | "mm"): number {
  const n = toNum(value);
  return unit === "mm" ? n / 25.4 : n;
}

export interface ExerciseComputedMetrics {
  isSubsea: boolean;
  calculatedTvdFt: number;
  eobMdFt: number;
  bitDepthFt: number;
  tfaSqIn: number;
  surfaceLinesVolBbl: number;
  internalDsVolBbl: number;
  steelDisplacementBbl: number;
  openHoleCapBblFt: number;
  casingCapBblFt: number;
  openHoleAnnularVolBbl: number;
  linerAnnularVolBbl: number;
  casingAnnularVolBbl: number;
  riserAnnularVolBbl: number;
  chokeLineVolBbl: number;
  boosterLineVolBbl: number;
  surfaceToBitVolBbl: number;
  bitToShoeVolBbl: number;
  bitToBopVolBbl: number;
  bitToChokeVolBbl: number;
  totalActiveSystemVolBbl: number;
  mp1OutputBblStk: number;
  mp2OutputBblStk: number;
  mp3OutputBblStk: number;
  surfaceToBitStk: number;
  bitToShoeStk: number;
  bitToBopStk: number;
  bitToChokeStk: number;
  chokeLineStk: number;
  totalActiveStk: number;
  dsNominalWeightKip: number;
  buoyancyFactor: number;
  dsBuoyedWeightKip: number;
  hookLoadKip: number;
  hydrostaticBhpPsi: number;
  formationPressurePsi: number;
  maaspPsi: number;
  maxCasingPressurePsi: number;
  maxBopPressurePsi: number;
  maxStaticEquipmentPsi: number;
  estimatedKmwPpg: number;
  activeFailuresCount: number;
}

export function computeExerciseMetrics(config: ExerciseConfigData): ExerciseComputedMetrics {
  const isSubsea = config.rigType === "Semi-Submersible";
  const md = Math.max(0, toNum(config.wellbore.mdFt));
  const kop = Math.max(0, toNum(config.wellbore.kopFt));
  const bur = Math.max(0, toNum(config.wellbore.buildRateDegPer100Ft));
  const tangentAngleDeg = Math.min(90, Math.max(0, toNum(config.wellbore.tangentAngleDeg)));
  const tangentLen = Math.max(0, toNum(config.wellbore.tangentLengthFt));
  const dropRate = Math.max(0, toNum(config.wellbore.dropOffRateDegPer100Ft));
  const dropAngleDeg = Math.min(tangentAngleDeg, Math.max(0, toNum(config.wellbore.dropAngleDeg)));

  let calculatedTvdFt = Math.max(0, toNum(config.wellbore.tvdFt));
  let eobMdFt = kop;

  if (config.wellbore.profileType === "Straight") {
    if (config.wellbore.autoCalcTvd) calculatedTvdFt = md;
    eobMdFt = 0;
  } else {
    const buildArcLen = bur > 0 ? (tangentAngleDeg / bur) * 100 : 0;
    const radiusFt = bur > 0 ? (180 / Math.PI) * (100 / bur) : 0;
    const thetaRad = (tangentAngleDeg * Math.PI) / 180;
    eobMdFt = kop + buildArcLen;

    if (config.wellbore.autoCalcTvd) {
      if (md <= kop) {
        calculatedTvdFt = md;
      } else if (md <= eobMdFt && radiusFt > 0) {
        const arc = md - kop;
        const inc = (arc / radiusFt);
        calculatedTvdFt = kop + radiusFt * Math.sin(inc);
      } else {
        let tvd = kop + radiusFt * Math.sin(thetaRad);
        const remAfterBuild = Math.max(0, md - eobMdFt);
        if (config.wellbore.profileType === "S-Type" && dropRate > 0) {
          const dropArcMax = ((tangentAngleDeg - dropAngleDeg) / dropRate) * 100;
          const tanPart = Math.min(remAfterBuild, tangentLen);
          tvd += tanPart * Math.cos(thetaRad);
          const remAfterTan = Math.max(0, remAfterBuild - tanPart);
          const dropPart = Math.min(remAfterTan, dropArcMax);
          const dropRadius = (180 / Math.PI) * (100 / dropRate);
          const alphaEnd = thetaRad - dropPart / dropRadius;
          tvd += dropRadius * (Math.sin(thetaRad) - Math.sin(alphaEnd));
          const holdAfterDrop = Math.max(0, remAfterTan - dropPart);
          tvd += holdAfterDrop * Math.cos(alphaEnd);
        } else {
          tvd += remAfterBuild * Math.cos(thetaRad);
        }
        calculatedTvdFt = tvd;
      }
    }
  }

  const bitDepthFt = Math.max(0, toNum(config.rkbToBitDepthFt, md));
  const mw = Math.max(0, toNum(config.fluid.activeSystem.mudWeightPpg));
  const seaWaterDensity = Math.max(0, toNum(config.fluid.activeSystem.seaWaterDensityPpg, 8.5));
  const mudlineDepth = Math.max(0, toNum(config.rkbToSeabedFt));
  const waterDepth = Math.max(0, toNum(config.seaDepthFt));
  const shoeMd = Math.max(0, toNum(config.wellbore.casing.shoeMdFt));
  const shoeTvd = Math.max(0, toNum(config.wellbore.casing.shoeTvdFt, shoeMd));

  // Bit TFA
  const nozzleAreaSum = config.tubulars.bit.nozzles32nd.reduce((acc, n) => {
    const d32 = Math.max(0, toNum(n));
    return acc + d32 * d32;
  }, 0);
  const tfaSqIn = (Math.PI / 4) * (nozzleAreaSum / 1024);

  // Surface lines
  const sl = config.fluid.surfaceLines;
  const computedSurfaceLinesVol =
    internalCapBblFt(toNum(sl.standpipeIdIn)) * toNum(sl.standpipeLengthFt) +
    internalCapBblFt(toNum(sl.hoseIdIn)) * toNum(sl.hoseLengthFt) +
    internalCapBblFt(toNum(sl.swivelIdIn)) * toNum(sl.swivelLengthFt) +
    internalCapBblFt(toNum(sl.kellyIdIn)) * toNum(sl.kellyLengthFt) +
    internalCapBblFt(toNum(sl.pumpLineIdIn)) * toNum(sl.pumpLineLengthFt);
  const overrideVol = toNum(sl.overrideSurfacePipeVolBbl, -1);
  const surfaceLinesVolBbl = overrideVol > 0 ? overrideVol : computedSurfaceLinesVol;

  // Tubulars internal volume, displacement & weight
  const dp1 = config.tubulars.drillPipe1;
  const dp2 = config.tubulars.drillPipe2;
  const hwdp = config.tubulars.hwdp;
  const dc1 = config.tubulars.drillCollar1;
  const dc2 = config.tubulars.drillCollar2;

  const hwdpLen = Math.max(0, toNum(hwdp.joints)) * 30;
  const dc1Len = Math.max(0, toNum(dc1.joints)) * 30;
  const dc2Len = dc2.enabled ? Math.max(0, toNum(dc2.joints)) * 30 : 0;
  const dp2Len = dp2.enabled ? Math.max(0, toNum(dp2.lengthFt)) : 0;
  const dp1Len = Math.max(0, toNum(dp1.lengthFt));

  const internalDsVolBbl =
    internalCapBblFt(toNum(dp1.idIn)) * dp1Len +
    internalCapBblFt(toNum(dp2.idIn)) * dp2Len +
    internalCapBblFt(toNum(hwdp.idIn)) * hwdpLen +
    internalCapBblFt(toNum(dc1.idIn)) * dc1Len +
    internalCapBblFt(toNum(dc2.idIn)) * dc2Len;

  const steelDispSeg = (od: number, id: number, len: number) =>
    annularCapBblFt(od, id) * len;
  const steelDisplacementBbl =
    steelDispSeg(toNum(dp1.odIn), toNum(dp1.idIn), dp1Len) +
    steelDispSeg(toNum(dp2.odIn), toNum(dp2.idIn), dp2Len) +
    steelDispSeg(toNum(hwdp.odIn), toNum(hwdp.idIn), hwdpLen) +
    steelDispSeg(toNum(dc1.odIn), toNum(dc1.idIn), dc1Len) +
    steelDispSeg(toNum(dc2.odIn), toNum(dc2.idIn), dc2Len);

  // Borehole & Annular capacities
  const holeId = toNum(config.wellbore.openHoleDiameterIn);
  const csgId = toNum(config.wellbore.casing.idIn);
  const linerEnabled = config.wellbore.liner.enabled;
  const linerId = toNum(config.wellbore.liner.idIn);
  const linerTop = toNum(config.wellbore.liner.topMdFt);
  const linerShoe = toNum(config.wellbore.liner.shoeMdFt);
  const riserId = lineIdToInches(config.flowNippleId, config.flowNippleUnit);
  const dpOd = toNum(dp1.odIn);
  const dcOd = toNum(dc1.odIn);

  const openHoleCapBblFt = internalCapBblFt(holeId);
  const casingCapBblFt = internalCapBblFt(csgId);

  const bottomCasedMd = linerEnabled ? Math.max(shoeMd, linerShoe) : shoeMd;
  const openHoleLen = Math.max(0, md - bottomCasedMd);
  const bhaInOpen = Math.min(openHoleLen, hwdpLen + dc1Len + dc2Len);
  const dpInOpen = Math.max(0, openHoleLen - bhaInOpen);
  const openHoleAnnularVolBbl =
    annularCapBblFt(holeId, dcOd) * bhaInOpen +
    annularCapBblFt(holeId, dpOd) * dpInOpen;

  const linerLen = linerEnabled ? Math.max(0, linerShoe - linerTop) : 0;
  const linerAnnularVolBbl = linerEnabled
    ? annularCapBblFt(linerId, dpOd) * linerLen
    : 0;

  const riserLen = isSubsea ? Math.min(mudlineDepth, md) : 0;
  const csgTopMd = isSubsea ? mudlineDepth : 0;
  const csgBottomMd = linerEnabled ? Math.min(shoeMd, linerTop) : shoeMd;
  const csgLen = Math.max(0, csgBottomMd - csgTopMd);
  const casingAnnularVolBbl = annularCapBblFt(csgId, dpOd) * csgLen;
  const riserAnnularVolBbl = isSubsea ? annularCapBblFt(riserId, dpOd) * riserLen : 0;

  const chokeIdIn = lineIdToInches(config.chokeKillLineId, config.chokeKillLineUnit);
  const chokeLineLen = isSubsea ? mudlineDepth : 0;
  const chokeLineVolBbl = internalCapBblFt(chokeIdIn) * chokeLineLen;
  const boosterLineVolBbl = isSubsea ? internalCapBblFt(4.0) * mudlineDepth : 0;

  const surfaceToBitVolBbl = surfaceLinesVolBbl + internalDsVolBbl;
  const bitToShoeVolBbl = openHoleAnnularVolBbl;
  const bitToBopVolBbl = openHoleAnnularVolBbl + linerAnnularVolBbl + casingAnnularVolBbl;
  const bitToChokeVolBbl = bitToBopVolBbl + chokeLineVolBbl;
  const activePitVol = Math.max(0, toNum(config.fluid.activeSystem.pitContentsBbl));
  const totalActiveSystemVolBbl =
    surfaceToBitVolBbl + bitToBopVolBbl + riserAnnularVolBbl + activePitVol;

  // Pump outputs & strokes
  const mp1OutputBblStk = calcPumpOutputBblStk(config.equipment.pumps.mp1);
  const mp2OutputBblStk = calcPumpOutputBblStk(config.equipment.pumps.mp2);
  const mp3OutputBblStk = calcPumpOutputBblStk(config.equipment.pumps.mp3);
  const refOut = mp1OutputBblStk > 0 ? mp1OutputBblStk : 0.0001;
  const toStk = (vol: number) => (mp1OutputBblStk > 0 ? Math.ceil(vol / refOut) : 0);

  // Weight & Hook Load
  const dsNominalWeightLb =
    toNum(dp1.weightLbFt) * dp1Len +
    toNum(dp2.weightLbFt) * dp2Len +
    toNum(hwdp.weightLbFt) * hwdpLen +
    toNum(dc1.weightLbFt) * dc1Len +
    toNum(dc2.weightLbFt) * dc2Len;
  const dsNominalWeightKip = dsNominalWeightLb / 1000;
  const buoyancyFactor = Math.max(0, 1 - mw / 65.5);
  const dsBuoyedWeightKip = dsNominalWeightKip * buoyancyFactor;
  const travelingKip = Math.max(0, toNum(config.travelingAssemblyWeightKip, 120));
  const hookLoadKip = travelingKip + dsBuoyedWeightKip;

  // Pressures & MAASP
  const hydrostaticBhpPsi = 0.051948 * mw * calculatedTvdFt;
  const porePpg = Math.max(0, toNum(config.formation.kickSetup.porePressurePpg));
  const formationPressurePsi = 0.051948 * porePpg * calculatedTvdFt;
  const leakOffPpg = Math.max(0, toNum(config.formation.shoeLot.leakOffGradientPpg));
  const maaspPsi = Math.max(0, 0.051948 * (leakOffPpg - mw) * shoeTvd);

  const bopTest = Math.max(0, toNum(config.equipment.bopStack.testPressurePsi));
  const csgBurst = Math.max(0, toNum(config.wellbore.casing.burstPsi));
  const csgDf = Math.max(0, toNum(config.equipment.bopStack.casingDesignFactor, 0.8));
  const subseaDiff = isSubsea
    ? 0.051948 * (mw * mudlineDepth - seaWaterDensity * waterDepth)
    : 0;
  const maxCasingPressurePsi = Math.max(0, csgBurst * csgDf - subseaDiff);
  const maxBopPressurePsi = Math.max(0, bopTest - subseaDiff);
  const maxStaticEquipmentPsi = Math.min(maxCasingPressurePsi, maxBopPressurePsi);

  const sidpp = Math.max(0, toNum(config.formation.kickSetup.sidppPsi));
  const estimatedKmwPpg =
    calculatedTvdFt > 0
      ? config.formation.kickSetup.mode === "Quick Pre-Set Kick"
        ? mw + sidpp / (0.051948 * calculatedTvdFt)
        : Math.max(mw, porePpg)
      : mw;

  const activeFailuresCount = config.formation.failures.filter((f) => f.enabled).length;

  return {
    isSubsea,
    calculatedTvdFt,
    eobMdFt,
    bitDepthFt,
    tfaSqIn,
    surfaceLinesVolBbl,
    internalDsVolBbl,
    steelDisplacementBbl,
    openHoleCapBblFt,
    casingCapBblFt,
    openHoleAnnularVolBbl,
    linerAnnularVolBbl,
    casingAnnularVolBbl,
    riserAnnularVolBbl,
    chokeLineVolBbl,
    boosterLineVolBbl,
    surfaceToBitVolBbl,
    bitToShoeVolBbl,
    bitToBopVolBbl,
    bitToChokeVolBbl,
    totalActiveSystemVolBbl,
    mp1OutputBblStk,
    mp2OutputBblStk,
    mp3OutputBblStk,
    surfaceToBitStk: toStk(surfaceToBitVolBbl),
    bitToShoeStk: toStk(bitToShoeVolBbl),
    bitToBopStk: toStk(bitToBopVolBbl),
    bitToChokeStk: toStk(bitToChokeVolBbl),
    chokeLineStk: toStk(chokeLineVolBbl),
    totalActiveStk: toStk(totalActiveSystemVolBbl),
    dsNominalWeightKip,
    buoyancyFactor,
    dsBuoyedWeightKip,
    hookLoadKip,
    hydrostaticBhpPsi,
    formationPressurePsi,
    maaspPsi,
    maxCasingPressurePsi,
    maxBopPressurePsi,
    maxStaticEquipmentPsi,
    estimatedKmwPpg,
    activeFailuresCount,
  };
}

export interface ValidationIssue {
  section: ExerciseSectionId;
  message: string;
}

export function validateExerciseConfig(config: ExerciseConfigData): {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
} {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!config.rigType) {
    errors.push({
      section: "rig",
      message: "Rig Type must be selected before submitting.",
    });
  }

  const flowNippleIdIn = lineIdToInches(config.flowNippleId, config.flowNippleUnit);
  const csgIdIn = toNum(config.wellbore.casing.idIn);
  if (flowNippleIdIn > 0 && csgIdIn > 0 && flowNippleIdIn < csgIdIn) {
    errors.push({
      section: "rig",
      message: `Flow Nipple / Riser ID (${flowNippleIdIn.toFixed(2)} in) must not be less than Casing ID (${csgIdIn.toFixed(2)} in).`,
    });
  }

  const md = toNum(config.wellbore.mdFt);
  const tvd = toNum(config.wellbore.tvdFt);
  if (md <= 0 || tvd <= 0) {
    errors.push({
      section: "wellbore",
      message: "Measured Depth (MD) and True Vertical Depth (TVD) must be greater than 0.",
    });
  } else if (md < tvd - 0.5) {
    errors.push({
      section: "wellbore",
      message: `Measured Depth (${md} ft) cannot be less than TVD (${tvd} ft).`,
    });
  }

  const shoeMd = toNum(config.wellbore.casing.shoeMdFt);
  if (md > 0 && shoeMd > md) {
    errors.push({
      section: "wellbore",
      message: `Casing Shoe Depth (${shoeMd} ft) cannot exceed Total MD (${md} ft).`,
    });
  }

  const bitSize = toNum(config.tubulars.bit.sizeIn);
  if (bitSize > 0 && csgIdIn > 0 && bitSize >= csgIdIn) {
    errors.push({
      section: "tubulars",
      message: `Bit Size (${bitSize} in) must be smaller than Casing ID (${csgIdIn} in).`,
    });
  }

  if (config.wellbore.liner.enabled) {
    const linerId = toNum(config.wellbore.liner.idIn);
    if (bitSize > 0 && linerId > 0 && bitSize >= linerId) {
      errors.push({
        section: "tubulars",
        message: `Bit Size (${bitSize} in) must be smaller than Liner ID (${linerId} in).`,
      });
    }
  }

  const mw = toNum(config.fluid.activeSystem.mudWeightPpg);
  if (mw <= 0) {
    errors.push({
      section: "fluid",
      message: "Initial Mud Weight must be greater than 0 ppg.",
    });
  }

  const pitCap = toNum(config.fluid.activeSystem.pitCapacityBbl);
  const pitContents = toNum(config.fluid.activeSystem.pitContentsBbl);
  if (pitCap < pitContents) {
    errors.push({
      section: "fluid",
      message: `Active Pit Capacity (${pitCap} bbl) cannot be smaller than Pit Contents (${pitContents} bbl).`,
    });
  }

  const mp1Eff = toNum(config.equipment.pumps.mp1.efficiencyPct);
  const mp1Out = calcPumpOutputBblStk(config.equipment.pumps.mp1);
  if (mp1Eff <= 0 || mp1Out <= 0) {
    errors.push({
      section: "equipment",
      message: "Mud Pump 1 efficiency and calculated output (bbl/stk) must be greater than 0.",
    });
  }

  // Non-blocking warnings
  if (pitContents > 0 && pitContents < 100) {
    warnings.push({
      section: "fluid",
      message: `Active Pit Contents (${pitContents} bbl) is very low (< 100 bbl).`,
    });
  }

  if (config.formation.reservoir.kickInhibit) {
    warnings.push({
      section: "formation",
      message: "Kick Inhibit is ON — formation influx will be blocked during the student session.",
    });
  }

  if (config.rigType === "Semi-Submersible" && toNum(config.seaDepthFt) <= 0) {
    warnings.push({
      section: "rig",
      message: "Semi-Submersible selected with Sea Depth set to 0 ft.",
    });
  }

  return { errors, warnings };
}

export type TrajectorySegment = "vertical" | "build" | "tangent" | "drop" | "hold";

export interface TrajectoryPoint {
  md: number;
  tvd: number;
  vs: number;
  incDeg: number;
  segment: TrajectorySegment;
}

export interface WellTrajectoryResult {
  points: TrajectoryPoint[];
  buildRadiusFt: number;
  eobMdFt: number;
  slantLengthFt: number;
  maxMdFt: number;
  maxTvdFt: number;
  maxVsFt: number;
  keyPoints: {
    bop?: TrajectoryPoint;
    kop?: TrajectoryPoint;
    shoe: TrajectoryPoint;
    linerTop?: TrajectoryPoint;
    linerShoe?: TrajectoryPoint;
    eob?: TrajectoryPoint;
    td: TrajectoryPoint;
  };
}

/**
 * Computes exact circular-arc Build & Hold and S-Type trajectory matching
 * DS3 Ch. 7 (pp. 22, 24, 95) and DrillSIM-20 directional geometry.
 */
export function computeWellTrajectory(config: ExerciseConfigData): WellTrajectoryResult {
  const isSubsea = config.rigType === "Semi-Submersible";
  const profile = config.wellbore.profileType;
  const md = Math.max(100, toNum(config.wellbore.mdFt, 1000));
  const kop = profile === "Straight" ? md : Math.min(md, Math.max(0, toNum(config.wellbore.kopFt)));
  const bur = profile === "Straight" ? 0 : Math.max(0, toNum(config.wellbore.buildRateDegPer100Ft));
  const tangentAngleDeg =
    profile === "Straight" ? 0 : Math.min(90, Math.max(0, toNum(config.wellbore.tangentAngleDeg)));
  const tangentLen = profile === "S-Type" ? Math.max(0, toNum(config.wellbore.tangentLengthFt)) : 0;
  const dropRate =
    profile === "S-Type" ? Math.max(0, toNum(config.wellbore.dropOffRateDegPer100Ft)) : 0;
  const dropAngleDeg =
    profile === "S-Type"
      ? Math.min(tangentAngleDeg, Math.max(0, toNum(config.wellbore.dropAngleDeg)))
      : tangentAngleDeg;

  const buildArcLen = bur > 0 ? (tangentAngleDeg / bur) * 100 : 0;
  const buildRadiusFt = bur > 0 ? (180 / Math.PI) * (100 / bur) : 0;
  const thetaRad = (tangentAngleDeg * Math.PI) / 180;
  const eobMdFt = profile === "Straight" ? 0 : Math.min(md, kop + buildArcLen);
  const fullEobMd = kop + buildArcLen;
  const dropArcMax = dropRate > 0 ? ((tangentAngleDeg - dropAngleDeg) / dropRate) * 100 : 0;
  const dropRadiusFt = dropRate > 0 ? (180 / Math.PI) * (100 / dropRate) : 0;

  const manualTvd = Math.max(0, toNum(config.wellbore.tvdFt, md));
  const straightTvdScale = !config.wellbore.autoCalcTvd && md > 0 ? manualTvd / md : 1;

  function sampleAtMd(rawMd: number): TrajectoryPoint {
    const s = Math.min(md, Math.max(0, rawMd));
    if (profile === "Straight" || buildRadiusFt <= 0 || tangentAngleDeg <= 0) {
      return {
        md: s,
        tvd: Math.max(0, s * straightTvdScale),
        vs: 0,
        incDeg: 0,
        segment: "vertical",
      };
    }

    if (s <= kop) {
      return { md: s, tvd: s, vs: 0, incDeg: 0, segment: "vertical" };
    }

    if (s <= fullEobMd) {
      const arc = s - kop;
      const alpha = arc / buildRadiusFt;
      return {
        md: s,
        tvd: kop + buildRadiusFt * Math.sin(alpha),
        vs: buildRadiusFt * (1 - Math.cos(alpha)),
        incDeg: (alpha * 180) / Math.PI,
        segment: "build",
      };
    }

    let tvd = kop + buildRadiusFt * Math.sin(thetaRad);
    let vs = buildRadiusFt * (1 - Math.cos(thetaRad));
    const remAfterBuild = s - fullEobMd;

    if (profile === "S-Type" && dropRadiusFt > 0 && dropArcMax > 0) {
      const tanPart = Math.min(remAfterBuild, tangentLen);
      tvd += tanPart * Math.cos(thetaRad);
      vs += tanPart * Math.sin(thetaRad);
      if (remAfterBuild <= tangentLen) {
        return {
          md: s,
          tvd,
          vs,
          incDeg: tangentAngleDeg,
          segment: "tangent",
        };
      }

      const remAfterTan = remAfterBuild - tangentLen;
      const dropPart = Math.min(remAfterTan, dropArcMax);
      const alphaEnd = thetaRad - dropPart / dropRadiusFt;
      tvd += dropRadiusFt * (Math.sin(thetaRad) - Math.sin(alphaEnd));
      vs += dropRadiusFt * (Math.cos(alphaEnd) - Math.cos(thetaRad));

      if (remAfterTan <= dropArcMax) {
        return {
          md: s,
          tvd,
          vs,
          incDeg: (alphaEnd * 180) / Math.PI,
          segment: "drop",
        };
      }

      const holdPart = remAfterTan - dropArcMax;
      tvd += holdPart * Math.cos(alphaEnd);
      vs += holdPart * Math.sin(alphaEnd);
      return {
        md: s,
        tvd,
        vs,
        incDeg: (alphaEnd * 180) / Math.PI,
        segment: "hold",
      };
    }

    // Build & Hold tangent section
    tvd += remAfterBuild * Math.cos(thetaRad);
    vs += remAfterBuild * Math.sin(thetaRad);
    return {
      md: s,
      tvd,
      vs,
      incDeg: tangentAngleDeg,
      segment: "tangent",
    };
  }

  const mudlineDepth = Math.max(0, toNum(config.rkbToSeabedFt));
  const shoeMd = Math.min(md, Math.max(0, toNum(config.wellbore.casing.shoeMdFt)));
  const linerEnabled = config.wellbore.liner.enabled;
  const linerTopMd = Math.min(md, Math.max(0, toNum(config.wellbore.liner.topMdFt)));
  const linerShoeMd = Math.min(md, Math.max(linerTopMd, toNum(config.wellbore.liner.shoeMdFt)));

  const mdSamples = new Set<number>();
  const numSteps = 60;
  for (let i = 0; i <= numSteps; i++) {
    mdSamples.add((md * i) / numSteps);
  }
  mdSamples.add(0);
  mdSamples.add(md);
  mdSamples.add(shoeMd);
  if (isSubsea && mudlineDepth > 0 && mudlineDepth <= md) mdSamples.add(mudlineDepth);
  if (profile !== "Straight" && kop > 0 && kop <= md) mdSamples.add(kop);
  if (profile !== "Straight" && fullEobMd > kop && fullEobMd <= md) mdSamples.add(fullEobMd);
  if (profile === "S-Type" && fullEobMd + tangentLen <= md) mdSamples.add(fullEobMd + tangentLen);
  if (profile === "S-Type" && fullEobMd + tangentLen + dropArcMax <= md) {
    mdSamples.add(fullEobMd + tangentLen + dropArcMax);
  }
  if (linerEnabled) {
    mdSamples.add(linerTopMd);
    mdSamples.add(linerShoeMd);
  }

  const sortedMds = Array.from(mdSamples).sort((a, b) => a - b);
  const points = sortedMds.map((s) => sampleAtMd(s));
  const td = points[points.length - 1] ?? {
    md,
    tvd: md,
    vs: 0,
    incDeg: 0,
    segment: "vertical" as TrajectorySegment,
  };

  const maxTvdFt = Math.max(100, ...points.map((p) => p.tvd));
  const maxVsFt = Math.max(0, ...points.map((p) => p.vs));
  const slantLengthFt =
    profile === "Straight" ? 0 : Math.max(0, md - Math.min(md, fullEobMd));

  return {
    points,
    buildRadiusFt,
    eobMdFt: fullEobMd <= md ? fullEobMd : md,
    slantLengthFt,
    maxMdFt: md,
    maxTvdFt,
    maxVsFt,
    keyPoints: {
      bop: isSubsea && mudlineDepth > 0 ? sampleAtMd(mudlineDepth) : undefined,
      kop: profile !== "Straight" && kop > 0 ? sampleAtMd(kop) : undefined,
      shoe: sampleAtMd(shoeMd),
      linerTop: linerEnabled ? sampleAtMd(linerTopMd) : undefined,
      linerShoe: linerEnabled ? sampleAtMd(linerShoeMd) : undefined,
      eob: profile !== "Straight" && buildArcLen > 0 && fullEobMd <= md ? sampleAtMd(fullEobMd) : undefined,
      td,
    },
  };
}

