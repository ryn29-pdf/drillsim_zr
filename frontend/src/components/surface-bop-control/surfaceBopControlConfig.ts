export type SurfaceBopControlLcdId =
  | "value_annular_pressure"
  | "value_manifold_pressure"
  | "value_flow_meter"
  | "value_accumulator_pressure"
  | "value_air_pressure";

export type SurfaceBopControlLcdAlias =
  | "annularPressure"
  | "manifoldPressure"
  | "flowMeter"
  | "accumulatorPressure"
  | "airPressure";

export type SurfaceBopControlValveKey =
  | "annular"
  | "upper_rams"
  | "blind_rams"
  | "kill_line"
  | "choke_line"
  | "lower_rams";

export type SurfaceBopControlValveState = "open" | "close";
export type SurfaceBopControlValveDisplayState = "open" | "close" | "transition";
export type SurfaceBopControlCircuit = "annular" | "manifold";
export type SurfaceBopControlButtonMode = "neutral" | "green" | "red";

export interface SurfaceBopControlButtonPalette {
  base: string;
  tl: string;
  br: string;
}

export interface SurfaceBopControlButtonPaletteSet {
  raised: SurfaceBopControlButtonPalette;
  pressed: SurfaceBopControlButtonPalette;
}

export interface SurfaceBopControlLcdSpec {
  rightX: number;
  y0: number;
}

export interface SurfaceBopControlValveSpec {
  key: SurfaceBopControlValveKey;
  openId: string;
  closeId: string;
  initial: SurfaceBopControlValveState;
  openColor: Exclude<SurfaceBopControlButtonMode, "neutral">;
  closeColor: Exclude<SurfaceBopControlButtonMode, "neutral">;
  durationMs: number;
  gallons: number;
  circuit: SurfaceBopControlCircuit;
  pressureDropPsi: number;
}

export interface SurfaceBopControlCallbacks {
  onValveChange?: (key: SurfaceBopControlValveKey, state: SurfaceBopControlValveState) => void;
  onAccumulatorPumpChange?: (on: boolean) => void;
  onButtonPress?: (buttonId: string) => void;
}

export interface SurfaceBopControlController {
  setLCD: (key: SurfaceBopControlLcdAlias | SurfaceBopControlLcdId, value: string | number) => void;
  setValve: (key: SurfaceBopControlValveKey, state: SurfaceBopControlValveState) => void;
  setAccumulatorPump: (on: boolean) => void;
  destroy: () => void;
}

export const SEG_H_TOP = "M1 0L8.78 0L9.78 1.11L8.56 2.22L1.22 2.22L0 1.11L1 0Z";
export const SEG_H_BOT = "M1.22 0L8.56 0L9.78 1.11L8.78 2.22L1 2.22L0 1.11L1.22 0Z";
export const SEG_H_MID = "M1 0L8.33 0L9.33 1L8.33 2L1 2L0 1L1 0Z";
export const SEG_VERT = "M1.22 0L2.44 1.11L2.44 7.44L1.22 8.56L0 7.44L0 1.11L1.22 0Z";
export const COMMA_PATH = "M0.33 0L2.67 0L2.67 2.56L1 4.67L0 4.67L1 2.56L0.33 2.56L0.33 0Z";
export const DOT_PATH = "M0 0L2.44 0L2.44 2.67L0 2.67L0 0Z";

export const DIGIT_W = 11.11;
export const DIGIT_STEP = 14.67;

export const SEG_DEFS: Record<string, { dx: number; dy: number; d: string }> = {
  a: { dx: 0.67, dy: 0.0, d: SEG_H_TOP },
  b: { dx: 8.67, dy: 1.33, d: SEG_VERT },
  c: { dx: 8.67, dy: 10.11, d: SEG_VERT },
  d: { dx: 0.67, dy: 17.78, d: SEG_H_BOT },
  e: { dx: 0.0, dy: 10.11, d: SEG_VERT },
  f: { dx: 0.0, dy: 1.33, d: SEG_VERT },
  g: { dx: 0.89, dy: 9.0, d: SEG_H_MID },
};

export const DIGIT_MAP: Record<string, readonly string[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "2": ["a", "b", "d", "e", "g"],
  "3": ["a", "b", "c", "d", "g"],
  "4": ["b", "c", "f", "g"],
  "5": ["a", "c", "d", "f", "g"],
  "6": ["a", "c", "d", "e", "f", "g"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
  "-": ["g"],
};

export const LCD_SPECS: Record<SurfaceBopControlLcdId, SurfaceBopControlLcdSpec> = {
  value_annular_pressure: { rightX: 939.0, y0: 46.5 },
  value_manifold_pressure: { rightX: 939.0, y0: 133.5 },
  value_flow_meter: { rightX: 939.0, y0: 251.5 },
  value_accumulator_pressure: { rightX: 939.0, y0: 345.5 },
  value_air_pressure: { rightX: 939.0, y0: 432.5 },
};

export const LCD_ALIASES: Record<SurfaceBopControlLcdAlias, SurfaceBopControlLcdId> = {
  annularPressure: "value_annular_pressure",
  manifoldPressure: "value_manifold_pressure",
  flowMeter: "value_flow_meter",
  accumulatorPressure: "value_accumulator_pressure",
  airPressure: "value_air_pressure",
};

export const BTN_PALETTES: Record<SurfaceBopControlButtonMode, SurfaceBopControlButtonPaletteSet> = {
  neutral: {
    raised: { base: "#BFBFBF", tl: "#EFEFEF", br: "#555555" },
    pressed: { base: "#B3B3B3", tl: "#555555", br: "#EFEFEF" },
  },
  green: {
    raised: { base: "#18FF00", tl: "#B8FFB0", br: "#0A7000" },
    pressed: { base: "#14E000", tl: "#0A7000", br: "#B8FFB0" },
  },
  red: {
    raised: { base: "#FF2424", tl: "#FFA3A3", br: "#8A0000" },
    pressed: { base: "#E51A1A", tl: "#8A0000", br: "#FFA3A3" },
  },
};

export const PUSH_TO_OPERATE_DURATION_MS = 5000;
export const LIMIT_SWITCH_DEADBAND = 0.08;
export const NOMINAL_ANNULAR_PSI = 900;
export const NOMINAL_MANIFOLD_PSI = 1500;
export const NOMINAL_ACCUMULATOR_PSI = 3000;
export const NOMINAL_AIR_PSI = 120;
export const ACCUMULATOR_PSI_PER_GAL = 15;
export const ACCUMULATOR_RECHARGE_PSI_PER_SEC = 85;
export const MIN_ACCUMULATOR_PSI = 1200;

export const SURFACE_BOP_CONTROL_VALVES: readonly SurfaceBopControlValveSpec[] = [
  {
    key: "annular",
    openId: "btn_annular_open",
    closeId: "btn_annular_close",
    initial: "open",
    openColor: "green",
    closeColor: "red",
    durationMs: 18000,
    gallons: 18.5,
    circuit: "annular",
    pressureDropPsi: 220,
  },
  {
    key: "upper_rams",
    openId: "btn_upper_rams_open",
    closeId: "btn_upper_rams_close",
    initial: "open",
    openColor: "green",
    closeColor: "red",
    durationMs: 12000,
    gallons: 5.8,
    circuit: "manifold",
    pressureDropPsi: 280,
  },
  {
    key: "blind_rams",
    openId: "btn_blind_rams_open",
    closeId: "btn_blind_rams_close",
    initial: "open",
    openColor: "green",
    closeColor: "red",
    durationMs: 12000,
    gallons: 5.8,
    circuit: "manifold",
    pressureDropPsi: 280,
  },
  {
    key: "kill_line",
    openId: "btn_kill_line_open",
    closeId: "btn_kill_line_close",
    initial: "close",
    openColor: "red",
    closeColor: "green",
    durationMs: 6000,
    gallons: 1.2,
    circuit: "manifold",
    pressureDropPsi: 180,
  },
  {
    key: "choke_line",
    openId: "btn_choke_line_open",
    closeId: "btn_choke_line_close",
    initial: "close",
    openColor: "red",
    closeColor: "green",
    durationMs: 6000,
    gallons: 1.2,
    circuit: "manifold",
    pressureDropPsi: 180,
  },
  {
    key: "lower_rams",
    openId: "btn_lower_rams_open",
    closeId: "btn_lower_rams_close",
    initial: "open",
    openColor: "green",
    closeColor: "red",
    durationMs: 12000,
    gallons: 5.8,
    circuit: "manifold",
    pressureDropPsi: 280,
  },
];

export const MOMENTARY_BUTTON_IDS: readonly string[] = [
  "btn_annular_pressure_inc",
  "btn_annular_pressure_dec",
  "btn_manifold_pressure_inc",
  "btn_manifold_pressure_dec",
  "btn_flow_meter_reset",
];
