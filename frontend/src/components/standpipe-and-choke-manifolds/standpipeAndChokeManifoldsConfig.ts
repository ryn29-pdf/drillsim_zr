export type StandpipeAndChokeManifoldsTapId =
  | "value_tap1"
  | "value_tap2"
  | "value_tap3"
  | "value_tap4";

export type StandpipeAndChokeManifoldsTapAlias = "tap1" | "tap2" | "tap3" | "tap4";

export type StandpipeAndChokeManifoldsValveState = "open" | "closed";

export type StandpipeAndChokeManifoldsValveOrientation = "v" | "h";

export type StandpipeAndChokeManifoldsValveId =
  | "valve_sp_bleed"
  | "valve_sp_top"
  | "valve_sp_mp1"
  | "valve_sp_choke_drop"
  | "valve_sp_kill_drop"
  | "valve_sp_mp2"
  | "valve_sp_mid_left"
  | "valve_sp_mid_center"
  | "valve_sp_mid_right"
  | "valve_cm_left_upper"
  | "valve_cm_left_mid"
  | "valve_cm_left_lower"
  | "valve_cm_mid_upper"
  | "valve_cm_mid_mid"
  | "valve_cm_mid_lower"
  | "valve_cm_right_upper"
  | "valve_cm_right_mid"
  | "valve_cm_right_lower"
  | "valve_cm_cross_lower";

export interface StandpipeAndChokeManifoldsLcdSpec {
  rightX: number;
  y0: number;
}

export interface StandpipeAndChokeManifoldsFlangeSpec {
  x: number;
  y: number;
  orient: StandpipeAndChokeManifoldsValveOrientation;
  size: number;
}

export interface StandpipeAndChokeManifoldsValveSpec {
  id: StandpipeAndChokeManifoldsValveId;
  x: number;
  y: number;
  o: StandpipeAndChokeManifoldsValveOrientation;
  initial: StandpipeAndChokeManifoldsValveState;
}

export interface StandpipeAndChokeManifoldsStateSnapshot {
  taps: Record<StandpipeAndChokeManifoldsTapId, number | string>;
  valves: Record<StandpipeAndChokeManifoldsValveId, StandpipeAndChokeManifoldsValveState>;
}

export interface StandpipeAndChokeManifoldsCallbacks {
  onValveChange?: (
    id: StandpipeAndChokeManifoldsValveId,
    state: StandpipeAndChokeManifoldsValveState
  ) => void;
}

export interface StandpipeAndChokeManifoldsController {
  setValve: (
    id: StandpipeAndChokeManifoldsValveId,
    state: StandpipeAndChokeManifoldsValveState
  ) => void;
  toggleValve: (id: StandpipeAndChokeManifoldsValveId) => void;
  getValveState: (id: StandpipeAndChokeManifoldsValveId) => StandpipeAndChokeManifoldsValveState | null;
  setLCD: (
    tapId: StandpipeAndChokeManifoldsTapAlias | StandpipeAndChokeManifoldsTapId,
    value: string | number
  ) => void;
  getState: () => StandpipeAndChokeManifoldsStateSnapshot;
  destroy: () => void;
}

export const COLOR_OPEN = "#00FF00";
export const COLOR_CLOSED = "#585858";
export const LCD_YELLOW = "#F7F77A";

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

export const LCD_SPECS: Record<StandpipeAndChokeManifoldsTapId, StandpipeAndChokeManifoldsLcdSpec> = {
  value_tap1: { rightX: 132.0, y0: 112.0 },
  value_tap2: { rightX: 295.0, y0: 112.0 },
  value_tap3: { rightX: 826.0, y0: 112.0 },
  value_tap4: { rightX: 972.0, y0: 112.0 },
};

export const LCD_ALIASES: Record<StandpipeAndChokeManifoldsTapAlias, StandpipeAndChokeManifoldsTapId> = {
  tap1: "value_tap1",
  tap2: "value_tap2",
  tap3: "value_tap3",
  tap4: "value_tap4",
};

export const DEGASSER_FLANGE: StandpipeAndChokeManifoldsFlangeSpec = {
  x: 675.5,
  y: 179.0,
  orient: "v",
  size: 24,
};

export const PIPE_BOLTED_FLANGES: readonly StandpipeAndChokeManifoldsFlangeSpec[] = [
  { x: 760.0, y: 184.0, orient: "v", size: 24 },
  { x: 829.0, y: 183.6, orient: "v", size: 24 },
  { x: 950.0, y: 183.6, orient: "v", size: 24 },
  { x: 745.6, y: 189.0, orient: "h", size: 26 },
  { x: 976.0, y: 189.0, orient: "h", size: 26 },
];

export const VALVE_SPECS: readonly StandpipeAndChokeManifoldsValveSpec[] = [
  { id: "valve_sp_bleed", x: 34.5, y: 355.0, o: "v", initial: "closed" },
  { id: "valve_sp_top", x: 115.5, y: 211.0, o: "v", initial: "open" },
  { id: "valve_sp_mp1", x: 115.5, y: 353.0, o: "v", initial: "open" },
  { id: "valve_sp_choke_drop", x: 260.5, y: 355.0, o: "v", initial: "closed" },
  { id: "valve_sp_kill_drop", x: 405.0, y: 354.0, o: "v", initial: "closed" },
  { id: "valve_sp_mp2", x: 493.5, y: 353.0, o: "v", initial: "open" },
  { id: "valve_sp_mid_left", x: 179.0, y: 308.5, o: "h", initial: "open" },
  { id: "valve_sp_mid_center", x: 323.0, y: 308.5, o: "h", initial: "open" },
  { id: "valve_sp_mid_right", x: 443.0, y: 308.5, o: "h", initial: "open" },
  { id: "valve_cm_left_upper", x: 760.0, y: 223.0, o: "v", initial: "open" },
  { id: "valve_cm_left_mid", x: 760.0, y: 292.0, o: "v", initial: "open" },
  { id: "valve_cm_left_lower", x: 760.0, y: 388.0, o: "v", initial: "open" },
  { id: "valve_cm_mid_upper", x: 829.0, y: 224.0, o: "v", initial: "closed" },
  { id: "valve_cm_mid_mid", x: 829.0, y: 292.0, o: "v", initial: "closed" },
  { id: "valve_cm_mid_lower", x: 829.0, y: 388.0, o: "v", initial: "closed" },
  { id: "valve_cm_right_upper", x: 950.0, y: 224.0, o: "v", initial: "closed" },
  { id: "valve_cm_right_mid", x: 950.0, y: 292.0, o: "v", initial: "closed" },
  { id: "valve_cm_right_lower", x: 950.0, y: 388.0, o: "v", initial: "open" },
  { id: "valve_cm_cross_lower", x: 860.0, y: 342.5, o: "h", initial: "closed" },
];
