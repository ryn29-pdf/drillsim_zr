import type { RigSelectionFields, RigTypeOption, LineUnitOption } from "../RigSelectionView";

export type ExerciseSectionId =
  | "rig"
  | "wellbore"
  | "tubulars"
  | "formation"
  | "fluid"
  | "equipment";

export type UnitSystemOption = "OILFIELD" | "METRIC" | "SI";
export type WellProfileType = "Straight" | "Build & Hold" | "S-Type";
export type TubularMode = "Drillstring" | "Tubing" | "Casing String";
export type FloatValveMode = "Not Fitted" | "Non-Ported" | "Ported";
export type IadcBitCode =
  | "1,1,1"
  | "1,1,6"
  | "1,3,4"
  | "2,1,1"
  | "2,1,4"
  | "5,1,7"
  | "7,1,7";
export type BearingType = "Unsealed" | "Sealed" | "Journal";
export type FormationFluidType = "Water" | "Oil" | "Gas";
export type InfluxTypeOption = "Gas Kick" | "Oil Influx" | "Saltwater";
export type KickMode =
  | "Drilling Into Kick"
  | "Quick Pre-Set Kick"
  | "Swabbing Exercise";
export type TargetControlMethod =
  | "Open / Free"
  | "Driller's Method"
  | "Wait & Weight"
  | "Volumetric";
export type FailureTriggerMode =
  | "Immediate"
  | "After Strokes"
  | "After Seconds"
  | "Random";
export type RheologyModel = "Bingham Plastic" | "Power Law";
export type PumpType = "Triplex" | "Duplex";

export interface GeologyLayer {
  id: string;
  name: string;
  topDepthFt: string;
  rockStrength: string;
  abrasionFactor: string;
  permeabilityMd: string;
  pressureGradientPsiFt: string;
  fluidType: FormationFluidType;
  isLossZone: boolean;
  isReservoir: boolean;
}

export interface FailureItem {
  id: string;
  label: string;
  category: "Rig Equipment" | "Downhole";
  enabled: boolean;
  triggerMode: FailureTriggerMode;
  triggerValue: string;
  severityPct: string;
}

export interface MudPumpSpec {
  label: string;
  enabled: boolean;
  type: PumpType;
  linerDiaIn: string;
  strokeLengthIn: string;
  rodDiaIn: string;
  efficiencyPct: string;
  maxPressurePsi: string;
  maxSpm: string;
  reliefValvePsi: string;
  reliefValveStatus: "Closed" | "Open";
}

export interface WellboreConfig {
  profileType: WellProfileType;
  kopFt: string;
  buildRateDegPer100Ft: string;
  tangentAngleDeg: string;
  tangentLengthFt: string;
  dropOffRateDegPer100Ft: string;
  dropAngleDeg: string;
  mdFt: string;
  tvdFt: string;
  autoCalcTvd: boolean;
  casing: {
    odIn: string;
    idIn: string;
    weightLbFt: string;
    collapsePsi: string;
    burstPsi: string;
    tensileKlbs: string;
    shoeMdFt: string;
    shoeTvdFt: string;
  };
  liner: {
    enabled: boolean;
    odIn: string;
    idIn: string;
    weightLbFt: string;
    topMdFt: string;
    shoeMdFt: string;
  };
  openHoleDiameterIn: string;
  perforations: {
    enabled: boolean;
    depthFt: string;
    lengthFt: string;
  };
}

export interface TubularsConfig {
  mode: TubularMode;
  initialLengthRunInFt: string;
  standsRacked: string;
  drillPipe1: {
    odIn: string;
    idIn: string;
    weightLbFt: string;
    lengthFt: string;
    tensileKlbs: string;
    maxTorqueFtLb: string;
    totalJoints: string;
  };
  drillPipe2: {
    enabled: boolean;
    odIn: string;
    idIn: string;
    weightLbFt: string;
    lengthFt: string;
  };
  hwdp: {
    odIn: string;
    idIn: string;
    weightLbFt: string;
    joints: string;
  };
  drillCollar1: {
    odIn: string;
    idIn: string;
    weightLbFt: string;
    joints: string;
  };
  drillCollar2: {
    enabled: boolean;
    odIn: string;
    idIn: string;
    weightLbFt: string;
    joints: string;
  };
  floatValve: FloatValveMode;
  bit: {
    iadcCode: IadcBitCode;
    sizeIn: string;
    ageHours: string;
    bearingType: BearingType;
    nozzleCoeff: string;
    nozzles32nd: [string, string, string, string];
  };
  workover: {
    tubingOdIn: string;
    tubingIdIn: string;
    tubingWeightLbFt: string;
    packerHeightFt: string;
    plugHeightFt: string;
    slidingSleeveHeightFt: string;
  };
  casingRun: {
    odIn: string;
    idIn: string;
    weightLb40Ft: string;
    floatCollarFitted: boolean;
  };
}

export interface FormationConfig {
  geologyLayers: GeologyLayer[];
  shoeLot: {
    leakOffGradientPpg: string;
    ruptureGradientPpg: string;
    propagationGradientPpg: string;
    fractureInhibit: boolean;
  };
  lossZone: {
    partialLossGradientPpg: string;
    totalLossGradientPpg: string;
    propagationGradientPpg: string;
    lossInhibit: boolean;
  };
  reservoir: {
    geothermalGradientFPer100Ft: string;
    surfaceTempF: string;
    mudlineTempF: string;
    annulusMigrationRateFtHr: string;
    drillpipeMigrationRateFtHr: string;
    bullheadDiffPsi: string;
    kickInhibit: boolean;
    secondaryKickInhibit: boolean;
    gasDensityPpg: string;
    oilDensityPpg: string;
    waterDensityPpg: string;
  };
  kickSetup: {
    mode: KickMode;
    kickDepthFt: string;
    kickVolumeBbl: string;
    sidppPsi: string;
    sicpPsi: string;
    porePressurePpg: string;
    influxType: InfluxTypeOption;
    kickIntensityPsi: string;
  };
  failures: FailureItem[];
  exerciseRules: {
    targetMethod: TargetControlMethod;
    lagTimeEnabled: boolean;
    showKickInDownhole: boolean;
    showBoreholePressures: boolean;
    simulationSpeed: "1x" | "2x" | "5x" | "10x";
  };
}

export interface FluidConfig {
  activeSystem: {
    mudWeightPpg: string;
    pitCapacityBbl: string;
    pitContentsBbl: string;
    theta600: string;
    theta300: string;
    plasticViscosityCp: string;
    yieldPoint: string;
    initialGel: string;
    rheologyModel: RheologyModel;
    settledSolidsBbl: string;
    makeupWaterRateBpm: string;
    seaWaterDensityPpg: string;
  };
  reserveSystem: {
    pitCapacityBbl: string;
    pitContentsBbl: string;
    mudWeightPpg: string;
    killMudColor: string;
  };
  solidsControl: {
    returnLineMaxFlowGpm: string;
    efficiencyPct: string;
    settledSolidsPct: string;
  };
  scv: {
    flowlineAt100SpmBbl: string;
    chokeAt40SpmBbl: string;
  };
  surfaceLines: {
    standpipeLengthFt: string;
    standpipeIdIn: string;
    hoseLengthFt: string;
    hoseIdIn: string;
    swivelLengthFt: string;
    swivelIdIn: string;
    kellyLengthFt: string;
    kellyIdIn: string;
    pumpLineLengthFt: string;
    pumpLineIdIn: string;
    overrideSurfacePipeVolBbl: string;
  };
  tripAndStrip: {
    tripTankCapacityBbl: string;
    tripTankInitialBbl: string;
    stripTankCapacityBbl: string;
    stripTankInitialBbl: string;
  };
}

export interface EquipmentConfig {
  pumps: {
    mp1: MudPumpSpec;
    mp2: MudPumpSpec;
    mp3: MudPumpSpec;
  };
  bopStack: {
    testPressurePsi: string;
    casingDesignFactor: string;
    choke1MaxDiaIn: string;
    choke2MaxDiaIn: string;
    chokeCoeff: string;
    annularCloseGal: string;
    annularOpenGal: string;
    upperRamCloseGal: string;
    blindRamCloseGal: string;
    lowerRamCloseGal: string;
    hcrCloseGal: string;
  };
  accumulator: {
    totalVolumeGal: string;
    prechargePsi: string;
    pumpInPsi: string;
    pumpOutPsi: string;
    lowAccAlarmPsi: string;
    maxOilVolumeGal: string;
    pumpOutputGpm: string;
    actuatorFlowRateGpm: string;
  };
  hoistingAndPower: {
    hoistLines: "8" | "10" | "12" | "14";
    derrickCapacityKlbs: string;
    lineBreakStrengthKlbs: string;
    drawworksMaxHp: string;
    rotaryMaxTorqueFtLb: string;
    scrRatingAmps: string;
  };
  initialLineUp: {
    bopState: "Open" | "Annular Closed" | "Upper Pipe Ram Closed";
    remoteChokePosPct: string;
    shutInType: "Hard Shut-In" | "Soft Shut-In";
    standpipeRoute:
      | "Drillstring -> Flowline"
      | "Drillstring -> Choke 1"
      | "Kill Line -> Flowline";
    pumpSuctionSource: "Active Tank" | "Reserve Tank";
  };
}

export interface ExerciseConfigData extends RigSelectionFields {
  // Meta & workflow
  exerciseName: string;
  exerciseDescription: string;
  unitSystem: UnitSystemOption;
  status: "draft" | "submitted";
  submittedAt: string | null;
  presetId: string;

  // Legacy flat fields preserved for Student Session & sim-core compatibility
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
  influxType: InfluxTypeOption;
  kickIntensityPsi: string;
  mudWeightPpg: string;
  plasticViscosityCp: string;
  yieldPoint: string;
  activePitBbl: string;
  pump1OutputBbl: string;
  pump2OutputBbl: string;
  chokeLineFrictionPsi: string;
  accumulatorPsi: string;

  // Structured modules 02-06
  wellbore: WellboreConfig;
  tubulars: TubularsConfig;
  formation: FormationConfig;
  fluid: FluidConfig;
  equipment: EquipmentConfig;
}

export interface ExerciseSnapshotRecord {
  id: string;
  name: string;
  savedAt: string;
  config: ExerciseConfigData;
}

export interface ExercisePresetDefinition {
  id: string;
  name: string;
  badge: string;
  description: string;
  config: ExerciseConfigData;
}

export const DEFAULT_RIG_SELECTION: RigSelectionFields = {
  rigType: "Land Rig or Platform",
  kelly: "Top Drive",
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
  rkbToSeabedFt: "0.00",
  seaDepthFt: "0.00",
  rkbToBitDepthFt: "10440",
  travelingAssemblyWeightKip: "120",
};

export function createDefaultFailures(): FailureItem[] {
  return [
    {
      id: "mp1_power_end",
      label: "Mud Pump 1 — Power End Failure",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "250",
      severityPct: "100",
    },
    {
      id: "mp1_fluid_end",
      label: "Mud Pump 1 — Fluid End Failure",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "400",
      severityPct: "80",
    },
    {
      id: "mp2_power_end",
      label: "Mud Pump 2 — Power End Failure",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "Random",
      triggerValue: "500",
      severityPct: "100",
    },
    {
      id: "choke_plugged",
      label: "Remote Choke Plugged",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "300",
      severityPct: "100",
    },
    {
      id: "choke_washout",
      label: "Remote Choke Washout",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "450",
      severityPct: "60",
    },
    {
      id: "bop_acc_fail",
      label: "Accumulator Pump / Seal Failure",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "After Seconds",
      triggerValue: "180",
      severityPct: "100",
    },
    {
      id: "gauge_error",
      label: "Standpipe / Choke Gauge Drift",
      category: "Rig Equipment",
      enabled: false,
      triggerMode: "Immediate",
      triggerValue: "0",
      severityPct: "15",
    },
    {
      id: "nozzle_plugged",
      label: "Bit Nozzle Plugged (1 Nozzle)",
      category: "Downhole",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "180",
      severityPct: "100",
    },
    {
      id: "nozzle_washed",
      label: "Bit Nozzle Washed Out",
      category: "Downhole",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "320",
      severityPct: "50",
    },
    {
      id: "lost_circulation",
      label: "Lost Circulation / Partial Returns",
      category: "Downhole",
      enabled: false,
      triggerMode: "After Seconds",
      triggerValue: "120",
      severityPct: "40",
    },
    {
      id: "pipe_washout",
      label: "Drill Pipe Washout / Twist-Off",
      category: "Downhole",
      enabled: false,
      triggerMode: "After Strokes",
      triggerValue: "600",
      severityPct: "50",
    },
  ];
}

export function createDefaultGeologyLayers(): GeologyLayer[] {
  return [
    {
      id: "geo-1",
      name: "Surface Clay / Sandstone",
      topDepthFt: "30",
      rockStrength: "30",
      abrasionFactor: "2",
      permeabilityMd: "5",
      pressureGradientPsiFt: "0.465",
      fluidType: "Water",
      isLossZone: false,
      isReservoir: false,
    },
    {
      id: "geo-2",
      name: "Intermediate Shale",
      topDepthFt: "4500",
      rockStrength: "50",
      abrasionFactor: "3",
      permeabilityMd: "1",
      pressureGradientPsiFt: "0.490",
      fluidType: "Water",
      isLossZone: false,
      isReservoir: false,
    },
    {
      id: "geo-3",
      name: "Transition Zone / Caprock",
      topDepthFt: "7800",
      rockStrength: "65",
      abrasionFactor: "5",
      permeabilityMd: "15",
      pressureGradientPsiFt: "0.530",
      fluidType: "Water",
      isLossZone: true,
      isReservoir: false,
    },
    {
      id: "geo-4",
      name: "Gas Pay Sandstone",
      topDepthFt: "10150",
      rockStrength: "45",
      abrasionFactor: "4",
      permeabilityMd: "180",
      pressureGradientPsiFt: "0.610",
      fluidType: "Gas",
      isLossZone: false,
      isReservoir: true,
    },
  ];
}

function calcPumpBblStk(pump: MudPumpSpec): number {
  const d = Number(pump.linerDiaIn);
  const l = Number(pump.strokeLengthIn);
  const r = Number(pump.rodDiaIn);
  const eff = Number(pump.efficiencyPct) / 100;
  if (!Number.isFinite(d) || !Number.isFinite(l) || !Number.isFinite(eff) || d <= 0 || l <= 0 || eff <= 0) {
    return 0;
  }
  if (pump.type === "Duplex") {
    const rod = Number.isFinite(r) && r > 0 ? r : 0;
    return Math.max(0, 0.000162 * l * (2 * d * d - rod * rod) * eff);
  }
  return Math.max(0, 0.000243 * d * d * l * eff);
}

/** Keeps all legacy flat fields synchronized with the structured nested sections. */
export function syncLegacyFields(cfg: ExerciseConfigData): ExerciseConfigData {
  const mp1Out = calcPumpBblStk(cfg.equipment.pumps.mp1);
  const mp2Out = calcPumpBblStk(cfg.equipment.pumps.mp2);
  const hwdpLen = (Number(cfg.tubulars.hwdp.joints) || 0) * 30;
  const dc1Len = (Number(cfg.tubulars.drillCollar1.joints) || 0) * 30;
  const dc2Len = cfg.tubulars.drillCollar2.enabled
    ? (Number(cfg.tubulars.drillCollar2.joints) || 0) * 30
    : 0;
  const bhaLen = hwdpLen + dc1Len + dc2Len;

  return {
    ...cfg,
    rigClass: cfg.rigClass || "PDSI #08.1 / H40D-M",
    bopRatingPsi: `${cfg.equipment.bopStack.testPressurePsi || "5000"} psi`,
    derrickCapacityKlbs: `${cfg.equipment.hoistingAndPower.derrickCapacityKlbs || "750"} klbs`,
    tvdFt: cfg.wellbore.tvdFt,
    mdFt: cfg.wellbore.mdFt,
    casingShoeFt: cfg.wellbore.casing.shoeMdFt,
    openHoleIn: cfg.wellbore.openHoleDiameterIn,
    drillPipeOdIn: cfg.tubulars.drillPipe1.odIn,
    hwdpLengthFt: String(Math.round(hwdpLen)),
    drillCollarOdIn: cfg.tubulars.drillCollar1.odIn,
    bhaLengthFt: String(Math.round(bhaLen)),
    porePressurePpg: cfg.formation.kickSetup.porePressurePpg,
    fractureGradientPpg: cfg.formation.shoeLot.ruptureGradientPpg,
    influxType: cfg.formation.kickSetup.influxType,
    kickIntensityPsi: cfg.formation.kickSetup.kickIntensityPsi,
    mudWeightPpg: cfg.fluid.activeSystem.mudWeightPpg,
    plasticViscosityCp: cfg.fluid.activeSystem.plasticViscosityCp,
    yieldPoint: cfg.fluid.activeSystem.yieldPoint,
    activePitBbl: cfg.fluid.activeSystem.pitContentsBbl,
    pump1OutputBbl: mp1Out > 0 ? mp1Out.toFixed(4) : cfg.pump1OutputBbl,
    pump2OutputBbl: mp2Out > 0 ? mp2Out.toFixed(4) : cfg.pump2OutputBbl,
    accumulatorPsi: cfg.equipment.accumulator.prechargePsi,
  };
}

export const DEFAULT_EXERCISE_CONFIG: ExerciseConfigData = syncLegacyFields({
  ...DEFAULT_RIG_SELECTION,
  exerciseName: "Surface Land — Vertical Kick Detection",
  exerciseDescription:
    "Standard land rig well control exercise with vertical hole, Top Drive, and gas kick detection.",
  unitSystem: "OILFIELD",
  status: "draft",
  submittedAt: null,
  presetId: "preset-land-vertical",

  rigClass: "PDSI #08.1 / H40D-M",
  bopRatingPsi: "10000 psi",
  derrickCapacityKlbs: "750 klbs",
  tvdFt: "10200",
  mdFt: "10450",
  casingShoeFt: "7800",
  openHoleIn: "8.5",
  drillPipeOdIn: "5.0",
  hwdpLengthFt: "900",
  drillCollarOdIn: "6.5",
  bhaLengthFt: "1500",
  porePressurePpg: "11.2",
  fractureGradientPpg: "14.8",
  influxType: "Gas Kick",
  kickIntensityPsi: "350",
  mudWeightPpg: "11.6",
  plasticViscosityCp: "18",
  yieldPoint: "14",
  activePitBbl: "650",
  pump1OutputBbl: "0.1195",
  pump2OutputBbl: "0.1195",
  chokeLineFrictionPsi: "180",
  accumulatorPsi: "1000",

  wellbore: {
    profileType: "Straight",
    kopFt: "0",
    buildRateDegPer100Ft: "0",
    tangentAngleDeg: "0",
    tangentLengthFt: "0",
    dropOffRateDegPer100Ft: "0",
    dropAngleDeg: "0",
    mdFt: "10450",
    tvdFt: "10200",
    autoCalcTvd: false,
    casing: {
      odIn: "9.625",
      idIn: "8.755",
      weightLbFt: "43.5",
      collapsePsi: "5330",
      burstPsi: "6330",
      tensileKlbs: "942",
      shoeMdFt: "7800",
      shoeTvdFt: "7800",
    },
    liner: {
      enabled: false,
      odIn: "7.0",
      idIn: "6.184",
      weightLbFt: "29.0",
      topMdFt: "7500",
      shoeMdFt: "9200",
    },
    openHoleDiameterIn: "8.5",
    perforations: {
      enabled: false,
      depthFt: "9900",
      lengthFt: "40",
    },
  },

  tubulars: {
    mode: "Drillstring",
    initialLengthRunInFt: "10440",
    standsRacked: "10",
    drillPipe1: {
      odIn: "5.0",
      idIn: "4.276",
      weightLbFt: "19.5",
      lengthFt: "8940",
      tensileKlbs: "437",
      maxTorqueFtLb: "31000",
      totalJoints: "420",
    },
    drillPipe2: {
      enabled: false,
      odIn: "5.0",
      idIn: "4.276",
      weightLbFt: "19.5",
      lengthFt: "0",
    },
    hwdp: {
      odIn: "5.0",
      idIn: "3.0",
      weightLbFt: "49.3",
      joints: "30",
    },
    drillCollar1: {
      odIn: "6.5",
      idIn: "2.8125",
      weightLbFt: "91.7",
      joints: "20",
    },
    drillCollar2: {
      enabled: false,
      odIn: "6.75",
      idIn: "2.8125",
      weightLbFt: "101.0",
      joints: "0",
    },
    floatValve: "Not Fitted",
    bit: {
      iadcCode: "1,1,6",
      sizeIn: "8.5",
      ageHours: "12",
      bearingType: "Sealed",
      nozzleCoeff: "0.95",
      nozzles32nd: ["12", "12", "12", "0"],
    },
    workover: {
      tubingOdIn: "3.5",
      tubingIdIn: "2.992",
      tubingWeightLbFt: "9.3",
      packerHeightFt: "120",
      plugHeightFt: "90",
      slidingSleeveHeightFt: "180",
    },
    casingRun: {
      odIn: "9.625",
      idIn: "8.755",
      weightLb40Ft: "1740",
      floatCollarFitted: true,
    },
  },

  formation: {
    geologyLayers: createDefaultGeologyLayers(),
    shoeLot: {
      leakOffGradientPpg: "14.3",
      ruptureGradientPpg: "14.8",
      propagationGradientPpg: "13.9",
      fractureInhibit: false,
    },
    lossZone: {
      partialLossGradientPpg: "14.1",
      totalLossGradientPpg: "14.6",
      propagationGradientPpg: "13.5",
      lossInhibit: true,
    },
    reservoir: {
      geothermalGradientFPer100Ft: "1.5",
      surfaceTempF: "75",
      mudlineTempF: "40",
      annulusMigrationRateFtHr: "1000",
      drillpipeMigrationRateFtHr: "1000",
      bullheadDiffPsi: "250",
      kickInhibit: false,
      secondaryKickInhibit: true,
      gasDensityPpg: "1.8",
      oilDensityPpg: "6.8",
      waterDensityPpg: "8.9",
    },
    kickSetup: {
      mode: "Drilling Into Kick",
      kickDepthFt: "10200",
      kickVolumeBbl: "10.0",
      sidppPsi: "207",
      sicpPsi: "268",
      porePressurePpg: "11.2",
      influxType: "Gas Kick",
      kickIntensityPsi: "350",
    },
    failures: createDefaultFailures(),
    exerciseRules: {
      targetMethod: "Open / Free",
      lagTimeEnabled: true,
      showKickInDownhole: false,
      showBoreholePressures: false,
      simulationSpeed: "1x",
    },
  },

  fluid: {
    activeSystem: {
      mudWeightPpg: "11.6",
      pitCapacityBbl: "800",
      pitContentsBbl: "650",
      theta600: "50",
      theta300: "32",
      plasticViscosityCp: "18",
      yieldPoint: "14",
      initialGel: "6",
      rheologyModel: "Bingham Plastic",
      settledSolidsBbl: "12",
      makeupWaterRateBpm: "2.0",
      seaWaterDensityPpg: "8.5",
    },
    reserveSystem: {
      pitCapacityBbl: "500",
      pitContentsBbl: "350",
      mudWeightPpg: "12.4",
      killMudColor: "#f59e0b",
    },
    solidsControl: {
      returnLineMaxFlowGpm: "1000",
      efficiencyPct: "85",
      settledSolidsPct: "15",
    },
    scv: {
      flowlineAt100SpmBbl: "30",
      chokeAt40SpmBbl: "7",
    },
    surfaceLines: {
      standpipeLengthFt: "100",
      standpipeIdIn: "4.0",
      hoseLengthFt: "55",
      hoseIdIn: "3.0",
      swivelLengthFt: "15",
      swivelIdIn: "2.75",
      kellyLengthFt: "40",
      kellyIdIn: "2.75",
      pumpLineLengthFt: "180",
      pumpLineIdIn: "4.0",
      overrideSurfacePipeVolBbl: "",
    },
    tripAndStrip: {
      tripTankCapacityBbl: "50",
      tripTankInitialBbl: "25",
      stripTankCapacityBbl: "10",
      stripTankInitialBbl: "0",
    },
  },

  equipment: {
    pumps: {
      mp1: {
        label: "Mud Pump 1",
        enabled: true,
        type: "Triplex",
        linerDiaIn: "6.5",
        strokeLengthIn: "12.0",
        rodDiaIn: "0",
        efficiencyPct: "97",
        maxPressurePsi: "5000",
        maxSpm: "120",
        reliefValvePsi: "4500",
        reliefValveStatus: "Closed",
      },
      mp2: {
        label: "Mud Pump 2",
        enabled: true,
        type: "Triplex",
        linerDiaIn: "6.5",
        strokeLengthIn: "12.0",
        rodDiaIn: "0",
        efficiencyPct: "97",
        maxPressurePsi: "5000",
        maxSpm: "120",
        reliefValvePsi: "4500",
        reliefValveStatus: "Closed",
      },
      mp3: {
        label: "Mud Pump 3 (Booster)",
        enabled: false,
        type: "Triplex",
        linerDiaIn: "6.0",
        strokeLengthIn: "12.0",
        rodDiaIn: "0",
        efficiencyPct: "97",
        maxPressurePsi: "5000",
        maxSpm: "120",
        reliefValvePsi: "4500",
        reliefValveStatus: "Closed",
      },
    },
    bopStack: {
      testPressurePsi: "5000",
      casingDesignFactor: "0.80",
      choke1MaxDiaIn: "1.5",
      choke2MaxDiaIn: "1.5",
      chokeCoeff: "65.0",
      annularCloseGal: "18.5",
      annularOpenGal: "15.2",
      upperRamCloseGal: "5.8",
      blindRamCloseGal: "5.8",
      lowerRamCloseGal: "5.8",
      hcrCloseGal: "1.2",
    },
    accumulator: {
      totalVolumeGal: "240",
      prechargePsi: "1000",
      pumpInPsi: "2700",
      pumpOutPsi: "3000",
      lowAccAlarmPsi: "2200",
      maxOilVolumeGal: "160",
      pumpOutputGpm: "18",
      actuatorFlowRateGpm: "40",
    },
    hoistingAndPower: {
      hoistLines: "10",
      derrickCapacityKlbs: "750",
      lineBreakStrengthKlbs: "120",
      drawworksMaxHp: "2000",
      rotaryMaxTorqueFtLb: "35000",
      scrRatingAmps: "1000",
    },
    initialLineUp: {
      bopState: "Open",
      remoteChokePosPct: "0",
      shutInType: "Hard Shut-In",
      standpipeRoute: "Drillstring -> Flowline",
      pumpSuctionSource: "Active Tank",
    },
  },
});

function cloneConfig<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export const BUILT_IN_PRESETS: ExercisePresetDefinition[] = [
  {
    id: "preset-land-vertical",
    name: "Surface Land — Vertical Kick Detection",
    badge: "Surface",
    description: "10,450 ft MD / 10,200 ft TVD, 11.6 ppg, Top Drive, Gas Kick.",
    config: cloneConfig(DEFAULT_EXERCISE_CONFIG),
  },
  {
    id: "preset-ds3-deviated-ww",
    name: "Surface Deviated — Wait & Weight (DS3 Ch.18)",
    badge: "Deviated",
    description:
      "4,000 ft MD / 3,404 ft TVD, KOP 1,500 ft, BUR 3°/100ft, 60° inc, 9.6 ppg, Non-Ported Float.",
    config: (() => {
      const c = cloneConfig(DEFAULT_EXERCISE_CONFIG);
      c.presetId = "preset-ds3-deviated-ww";
      c.exerciseName = "Surface Deviated — Wait & Weight (DS3 Ch.18)";
      c.exerciseDescription =
        "Worked deviated well exercise from DS3 Chapter 18 with piecewise DP pressure schedule and non-ported float valve.";
      c.rigType = "Land Rig or Platform";
      c.kelly = "Top Drive";
      c.rkbToBitDepthFt = "4000";
      c.wellbore.profileType = "Build & Hold";
      c.wellbore.kopFt = "1500";
      c.wellbore.buildRateDegPer100Ft = "3.0";
      c.wellbore.tangentAngleDeg = "60";
      c.wellbore.tangentLengthFt = "500";
      c.wellbore.mdFt = "4000";
      c.wellbore.tvdFt = "3404";
      c.wellbore.autoCalcTvd = true;
      c.wellbore.casing.shoeMdFt = "2297";
      c.wellbore.casing.shoeTvdFt = "2180";
      c.tubulars.initialLengthRunInFt = "4000";
      c.tubulars.drillPipe1.lengthFt = "3000";
      c.tubulars.hwdp.joints = "11";
      c.tubulars.drillCollar1.joints = "22";
      c.tubulars.floatValve = "Non-Ported";
      c.fluid.activeSystem.mudWeightPpg = "9.6";
      c.fluid.activeSystem.plasticViscosityCp = "15";
      c.fluid.activeSystem.yieldPoint = "10";
      c.fluid.activeSystem.theta600 = "40";
      c.fluid.activeSystem.theta300 = "25";
      c.fluid.reserveSystem.mudWeightPpg = "10.8";
      c.formation.kickSetup.mode = "Quick Pre-Set Kick";
      c.formation.kickSetup.kickDepthFt = "4000";
      c.formation.kickSetup.kickVolumeBbl = "10.13";
      c.formation.kickSetup.sidppPsi = "207";
      c.formation.kickSetup.sicpPsi = "268";
      c.formation.kickSetup.porePressurePpg = "10.77";
      c.formation.kickSetup.influxType = "Gas Kick";
      c.formation.exerciseRules.targetMethod = "Wait & Weight";
      c.equipment.initialLineUp.bopState = "Upper Pipe Ram Closed";
      c.equipment.initialLineUp.remoteChokePosPct = "0";
      c.equipment.initialLineUp.standpipeRoute = "Drillstring -> Choke 1";
      return syncLegacyFields(c);
    })(),
  },
  {
    id: "preset-subsea-deepwater",
    name: "Subsea Semi-Sub — Deepwater Kick",
    badge: "Subsea",
    description:
      "9,842 ft MD, Water Depth 3,281 ft, Riser 19.75 in, MP3 Booster Line enabled.",
    config: (() => {
      const c = cloneConfig(DEFAULT_EXERCISE_CONFIG);
      c.presetId = "preset-subsea-deepwater";
      c.exerciseName = "Subsea Semi-Sub — Deepwater Kick";
      c.exerciseDescription =
        "Subsea deepwater kick exercise with marine riser, choke line friction, and MP3 booster pump.";
      c.rigType = "Semi-Submersible";
      c.kelly = "Top Drive";
      c.drillStringCompensator = "Fitted";
      c.flowNippleId = "19.75";
      c.rkbToSeabedFt = "3363";
      c.seaDepthFt = "3281";
      c.airGapFt = "82.00";
      c.flowlineToGroundFt = "67.00";
      c.chokeLineFrictionFactor = "2.50";
      c.rkbToBitDepthFt = "9842";
      c.wellbore.mdFt = "9842";
      c.wellbore.tvdFt = "9842";
      c.wellbore.casing.shoeMdFt = "7300";
      c.wellbore.casing.shoeTvdFt = "7300";
      c.wellbore.casing.odIn = "13.375";
      c.wellbore.casing.idIn = "12.515";
      c.wellbore.liner.enabled = true;
      c.wellbore.liner.odIn = "9.625";
      c.wellbore.liner.idIn = "8.755";
      c.wellbore.liner.topMdFt = "5300";
      c.wellbore.liner.shoeMdFt = "7300";
      c.tubulars.drillPipe1.lengthFt = "8858";
      c.tubulars.hwdp.joints = "11";
      c.tubulars.drillCollar1.joints = "22";
      c.tubulars.initialLengthRunInFt = "9842";
      c.fluid.activeSystem.mudWeightPpg = "9.6";
      c.fluid.activeSystem.pitCapacityBbl = "900";
      c.fluid.activeSystem.pitContentsBbl = "500";
      c.fluid.reserveSystem.mudWeightPpg = "10.6";
      c.equipment.pumps.mp3.enabled = true;
      c.equipment.bopStack.testPressurePsi = "10000";
      c.formation.kickSetup.porePressurePpg = "10.4";
      c.formation.exerciseRules.targetMethod = "Driller's Method";
      return syncLegacyFields(c);
    })(),
  },
  {
    id: "preset-swabbing-volumetric",
    name: "Surface Land — Swabbing & Volumetric Exercise",
    badge: "Swabbing",
    description:
      "8,500 ft TVD, pore pressure 9.5 vs 9.6 ppg MW for swabbing & lubricate/bleed.",
    config: (() => {
      const c = cloneConfig(DEFAULT_EXERCISE_CONFIG);
      c.presetId = "preset-swabbing-volumetric";
      c.exerciseName = "Surface Land — Swabbing & Volumetric Exercise";
      c.exerciseDescription =
        "Minimal overbalance exercise designed to induce a swabbed gas kick while tripping out and practice volumetric control.";
      c.rigType = "Land Rig or Platform";
      c.kelly = "Hexagonal Kelly";
      c.rkbToBitDepthFt = "8500";
      c.wellbore.mdFt = "8500";
      c.wellbore.tvdFt = "8500";
      c.wellbore.casing.shoeMdFt = "6000";
      c.wellbore.casing.shoeTvdFt = "6000";
      c.tubulars.initialLengthRunInFt = "8500";
      c.tubulars.drillPipe1.lengthFt = "7000";
      c.fluid.activeSystem.mudWeightPpg = "9.6";
      c.fluid.activeSystem.plasticViscosityCp = "14";
      c.fluid.activeSystem.yieldPoint = "12";
      c.formation.kickSetup.mode = "Swabbing Exercise";
      c.formation.kickSetup.porePressurePpg = "9.5";
      c.formation.kickSetup.kickIntensityPsi = "150";
      c.formation.reservoir.annulusMigrationRateFtHr = "1200";
      c.formation.exerciseRules.targetMethod = "Volumetric";
      return syncLegacyFields(c);
    })(),
  },
];

function normalizeRigType(val: unknown): RigTypeOption | "" {
  if (val === "Land Rig or Platform") return "Land Rig or Platform";
  if (val === "Semi-Submersible") return "Semi-Submersible";
  if (
    val === "Platform Workover" ||
    val === "Jack-Up Rig" ||
    val === "Offshore Jack-Up"
  ) {
    return "Platform Workover";
  }
  if (val === "Land Workover") return "Land Workover";
  return "";
}

function normalizeUnit(val: unknown): LineUnitOption {
  return val === "mm" ? "mm" : "in";
}

/** Deep-merges legacy flat or partial payloads into a complete ExerciseConfigData object. */
export function normalizeExerciseConfig(
  raw: Partial<ExerciseConfigData> | null | undefined
): ExerciseConfigData {
  const base = cloneConfig(DEFAULT_EXERCISE_CONFIG);
  if (!raw || typeof raw !== "object") {
    return base;
  }

  const mergedWellbore: WellboreConfig = {
    ...base.wellbore,
    ...(raw.wellbore ?? {}),
    mdFt: raw.wellbore?.mdFt ?? raw.mdFt ?? base.wellbore.mdFt,
    tvdFt: raw.wellbore?.tvdFt ?? raw.tvdFt ?? base.wellbore.tvdFt,
    openHoleDiameterIn:
      raw.wellbore?.openHoleDiameterIn ??
      raw.openHoleIn ??
      base.wellbore.openHoleDiameterIn,
    casing: {
      ...base.wellbore.casing,
      ...(raw.wellbore?.casing ?? {}),
      shoeMdFt:
        raw.wellbore?.casing?.shoeMdFt ??
        raw.casingShoeFt ??
        base.wellbore.casing.shoeMdFt,
    },
    liner: {
      ...base.wellbore.liner,
      ...(raw.wellbore?.liner ?? {}),
    },
    perforations: {
      ...base.wellbore.perforations,
      ...(raw.wellbore?.perforations ?? {}),
    },
  };

  const mergedTubulars: TubularsConfig = {
    ...base.tubulars,
    ...(raw.tubulars ?? {}),
    drillPipe1: {
      ...base.tubulars.drillPipe1,
      ...(raw.tubulars?.drillPipe1 ?? {}),
      odIn:
        raw.tubulars?.drillPipe1?.odIn ??
        raw.drillPipeOdIn ??
        base.tubulars.drillPipe1.odIn,
    },
    drillPipe2: {
      ...base.tubulars.drillPipe2,
      ...(raw.tubulars?.drillPipe2 ?? {}),
    },
    hwdp: {
      ...base.tubulars.hwdp,
      ...(raw.tubulars?.hwdp ?? {}),
    },
    drillCollar1: {
      ...base.tubulars.drillCollar1,
      ...(raw.tubulars?.drillCollar1 ?? {}),
      odIn:
        raw.tubulars?.drillCollar1?.odIn ??
        raw.drillCollarOdIn ??
        base.tubulars.drillCollar1.odIn,
    },
    drillCollar2: {
      ...base.tubulars.drillCollar2,
      ...(raw.tubulars?.drillCollar2 ?? {}),
    },
    bit: {
      ...base.tubulars.bit,
      ...(raw.tubulars?.bit ?? {}),
      nozzles32nd:
        Array.isArray(raw.tubulars?.bit?.nozzles32nd) &&
        raw.tubulars.bit.nozzles32nd.length === 4
          ? (raw.tubulars.bit.nozzles32nd as [string, string, string, string])
          : base.tubulars.bit.nozzles32nd,
    },
    workover: {
      ...base.tubulars.workover,
      ...(raw.tubulars?.workover ?? {}),
    },
    casingRun: {
      ...base.tubulars.casingRun,
      ...(raw.tubulars?.casingRun ?? {}),
    },
  };

  const mergedFormation: FormationConfig = {
    ...base.formation,
    ...(raw.formation ?? {}),
    geologyLayers:
      Array.isArray(raw.formation?.geologyLayers) &&
      raw.formation.geologyLayers.length > 0
        ? raw.formation.geologyLayers
        : base.formation.geologyLayers,
    shoeLot: {
      ...base.formation.shoeLot,
      ...(raw.formation?.shoeLot ?? {}),
      ruptureGradientPpg:
        raw.formation?.shoeLot?.ruptureGradientPpg ??
        raw.fractureGradientPpg ??
        base.formation.shoeLot.ruptureGradientPpg,
    },
    lossZone: {
      ...base.formation.lossZone,
      ...(raw.formation?.lossZone ?? {}),
    },
    reservoir: {
      ...base.formation.reservoir,
      ...(raw.formation?.reservoir ?? {}),
    },
    kickSetup: {
      ...base.formation.kickSetup,
      ...(raw.formation?.kickSetup ?? {}),
      porePressurePpg:
        raw.formation?.kickSetup?.porePressurePpg ??
        raw.porePressurePpg ??
        base.formation.kickSetup.porePressurePpg,
      influxType:
        raw.formation?.kickSetup?.influxType ??
        raw.influxType ??
        base.formation.kickSetup.influxType,
      kickIntensityPsi:
        raw.formation?.kickSetup?.kickIntensityPsi ??
        raw.kickIntensityPsi ??
        base.formation.kickSetup.kickIntensityPsi,
    },
    failures:
      Array.isArray(raw.formation?.failures) && raw.formation.failures.length > 0
        ? raw.formation.failures
        : base.formation.failures,
    exerciseRules: {
      ...base.formation.exerciseRules,
      ...(raw.formation?.exerciseRules ?? {}),
    },
  };

  const mergedFluid: FluidConfig = {
    ...base.fluid,
    ...(raw.fluid ?? {}),
    activeSystem: {
      ...base.fluid.activeSystem,
      ...(raw.fluid?.activeSystem ?? {}),
      mudWeightPpg:
        raw.fluid?.activeSystem?.mudWeightPpg ??
        raw.mudWeightPpg ??
        base.fluid.activeSystem.mudWeightPpg,
      plasticViscosityCp:
        raw.fluid?.activeSystem?.plasticViscosityCp ??
        raw.plasticViscosityCp ??
        base.fluid.activeSystem.plasticViscosityCp,
      yieldPoint:
        raw.fluid?.activeSystem?.yieldPoint ??
        raw.yieldPoint ??
        base.fluid.activeSystem.yieldPoint,
      pitContentsBbl:
        raw.fluid?.activeSystem?.pitContentsBbl ??
        raw.activePitBbl ??
        base.fluid.activeSystem.pitContentsBbl,
    },
    reserveSystem: {
      ...base.fluid.reserveSystem,
      ...(raw.fluid?.reserveSystem ?? {}),
    },
    solidsControl: {
      ...base.fluid.solidsControl,
      ...(raw.fluid?.solidsControl ?? {}),
    },
    scv: {
      ...base.fluid.scv,
      ...(raw.fluid?.scv ?? {}),
    },
    surfaceLines: {
      ...base.fluid.surfaceLines,
      ...(raw.fluid?.surfaceLines ?? {}),
    },
    tripAndStrip: {
      ...base.fluid.tripAndStrip,
      ...(raw.fluid?.tripAndStrip ?? {}),
    },
  };

  const mergedEquipment: EquipmentConfig = {
    ...base.equipment,
    ...(raw.equipment ?? {}),
    pumps: {
      mp1: {
        ...base.equipment.pumps.mp1,
        ...(raw.equipment?.pumps?.mp1 ?? {}),
      },
      mp2: {
        ...base.equipment.pumps.mp2,
        ...(raw.equipment?.pumps?.mp2 ?? {}),
      },
      mp3: {
        ...base.equipment.pumps.mp3,
        ...(raw.equipment?.pumps?.mp3 ?? {}),
      },
    },
    bopStack: {
      ...base.equipment.bopStack,
      ...(raw.equipment?.bopStack ?? {}),
    },
    accumulator: {
      ...base.equipment.accumulator,
      ...(raw.equipment?.accumulator ?? {}),
      prechargePsi:
        raw.equipment?.accumulator?.prechargePsi ??
        raw.accumulatorPsi ??
        base.equipment.accumulator.prechargePsi,
    },
    hoistingAndPower: {
      ...base.equipment.hoistingAndPower,
      ...(raw.equipment?.hoistingAndPower ?? {}),
    },
    initialLineUp: {
      ...base.equipment.initialLineUp,
      ...(raw.equipment?.initialLineUp ?? {}),
    },
  };

  return syncLegacyFields({
    ...base,
    ...raw,
    rigType: normalizeRigType(raw.rigType) || base.rigType,
    chokeKillLineUnit: normalizeUnit(raw.chokeKillLineUnit),
    flowNippleUnit: normalizeUnit(raw.flowNippleUnit),
    wellbore: mergedWellbore,
    tubulars: mergedTubulars,
    formation: mergedFormation,
    fluid: mergedFluid,
    equipment: mergedEquipment,
  });
}
