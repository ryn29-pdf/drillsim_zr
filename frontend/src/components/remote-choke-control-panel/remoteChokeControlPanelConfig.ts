export type LcdId =
  | "value_spm"
  | "value_total_strokes"
  | "value_kill_line_psi"
  | "value_pump1_spm"
  | "value_pump2_spm"
  | "value_return_flow"
  | "value_mud_weight_in"
  | "value_mud_weight_out"
  | "value_bit_depth"
  | "value_pit_gl"
  | "value_pit_volume";

export type LcdAlias =
  | "spm"
  | "totalStrokes"
  | "killLine"
  | "pump1"
  | "pump2"
  | "returnFlow"
  | "mudWeightIn"
  | "mudWeightOut"
  | "bitDepth"
  | "pitGL"
  | "pitVolume";

export type SwitchId = "switch_p1" | "switch_p2" | "switch_pump1" | "switch_pump2";
export type KnobId = "knob_pump1" | "knob_pump2" | "knob_hydraulic_regulator";

export interface LcdSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  digitH: number;
  padR: number;
}

export interface SwitchSpec {
  id: SwitchId;
  baseId: string;
  leverId: string;
  cx: number;
  cy: number;
  scale: number;
  hit: readonly [number, number, number, number];
}

export interface KnobSpec {
  id: KnobId;
  dialId: string;
  cx: number;
  cy: number;
  d: number;
  r: number;
  nativeAngle: number;
  min?: number;
  max?: number;
  step?: number;
  lcdId?: LcdId;
}

export interface HoldLeverButtonSpec {
  id: "btn_choke_open" | "btn_choke_close";
  bgId: string;
  labelId: string;
  cx: number;
  cy: number;
  targetDeg: number;
}

export interface SilverButtonSpec {
  id: string;
  bgId: string;
  labelId: string;
  cx: number;
  cy: number;
  knobId?: KnobId;
  delta?: number;
}

export interface RemoteChokeControlPanelCallbacks {
  onPumpSpmChange?: (pump: 1 | 2, spm: number) => void;
  onSwitchChange?: (id: SwitchId, on: boolean) => void;
  onLeverChange?: (angleDeg: number) => void;
  onStrokesReset?: () => void;
}

export interface RemoteChokeControlPanelController {
  setLCD: (key: LcdAlias | LcdId, value: string | number) => void;
  setDrillpipePsi: (psi: number) => void;
  setCasingPsi: (psi: number) => void;
  setChokePosition: (openFraction: number) => void;
  setSwitch: (id: SwitchId, isOn: boolean, immediate?: boolean) => void;
  setKnob: (id: KnobId, angleDeg: number) => number;
  setKnobValue: (id: KnobId, value: number) => number;
  getKnobValue: (id: KnobId) => number;
  setChokeLever: (deg: number) => number;
  destroy: () => void;
}

export const SEG_MAP: Record<string, readonly number[]> = {
  "0": [1, 1, 1, 1, 1, 1, 0],
  "1": [0, 1, 1, 0, 0, 0, 0],
  "2": [1, 1, 0, 1, 1, 0, 1],
  "3": [1, 1, 1, 1, 0, 0, 1],
  "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1],
  "6": [1, 0, 1, 1, 1, 1, 1],
  "7": [1, 1, 1, 0, 0, 0, 0],
  "8": [1, 1, 1, 1, 1, 1, 1],
  "9": [1, 1, 1, 1, 0, 1, 1],
  "-": [0, 0, 0, 0, 0, 0, 1],
};

export const DIGIT_SEGMENTS: readonly string[] = [
  "1.5,0 8.5,0 9.4,1.0 8.3,2.0 1.7,2.0 0.6,1.0",
  "8.9,1.2 10,2.2 10,7.9 8.9,8.9 7.8,7.9 7.8,2.2",
  "8.9,9.1 10,10.1 10,15.8 8.9,16.8 7.8,15.8 7.8,10.1",
  "1.7,16.0 8.3,16.0 9.4,17.0 8.5,18 1.5,18 0.6,17.0",
  "1.1,9.1 2.2,10.1 2.2,15.8 1.1,16.8 0,15.8 0,10.1",
  "1.1,1.2 2.2,2.2 2.2,7.9 1.1,8.9 0,7.9 0,2.2",
  "1.7,8.1 8.3,8.1 9.2,9.0 8.3,9.9 1.7,9.9 0.8,9.0",
];

export const LCD_SPECS: Record<LcdId, LcdSpec> = {
  value_spm:            { x: 462.5, y: 37.5,  w: 99, h: 31, digitH: 19.6, padR: 5.0 },
  value_total_strokes:  { x: 462.5, y: 111.5, w: 99, h: 31, digitH: 19.6, padR: 5.0 },
  value_kill_line_psi:  { x: 185.5, y: 259.5, w: 69, h: 17, digitH: 12.2, padR: 4.0 },
  value_pump1_spm:      { x: 143.5, y: 317.5, w: 77, h: 25, digitH: 16.6, padR: 5.0 },
  value_pump2_spm:      { x: 143.5, y: 431.5, w: 77, h: 25, digitH: 16.6, padR: 5.0 },
  value_return_flow:    { x: 165.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
  value_mud_weight_in:  { x: 285.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
  value_mud_weight_out: { x: 405.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
  value_bit_depth:      { x: 525.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
  value_pit_gl:         { x: 645.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
  value_pit_volume:     { x: 765.5, y: 539.5, w: 93, h: 19, digitH: 13.7, padR: 4.5 },
};

export const LCD_ALIASES: Record<LcdAlias, LcdId> = {
  spm: "value_spm",
  totalStrokes: "value_total_strokes",
  killLine: "value_kill_line_psi",
  pump1: "value_pump1_spm",
  pump2: "value_pump2_spm",
  returnFlow: "value_return_flow",
  mudWeightIn: "value_mud_weight_in",
  mudWeightOut: "value_mud_weight_out",
  bitDepth: "value_bit_depth",
  pitGL: "value_pit_gl",
  pitVolume: "value_pit_volume",
};

export const SWITCH_SPECS: readonly SwitchSpec[] = [
  { id: "switch_p1",    baseId: "switch_p1_base",    leverId: "switch_p1_lever",    cx: 406, cy: 193, scale: 1,       hit: [389, 172, 34, 42] },
  { id: "switch_p2",    baseId: "switch_p2_base",    leverId: "switch_p2_lever",    cx: 462, cy: 193, scale: 1,       hit: [445, 172, 34, 42] },
  { id: "switch_pump1", baseId: "switch_pump1_base", leverId: "switch_pump1_lever", cx: 123, cy: 341, scale: 24 / 28, hit: [108, 322, 30, 38] },
  { id: "switch_pump2", baseId: "switch_pump2_base", leverId: "switch_pump2_lever", cx: 123, cy: 455, scale: 24 / 28, hit: [108, 436, 30, 38] },
];

// Knob dial PNG white triangle pointer rests at -39.2 deg CW from top
export const KNOB_SPECS: readonly KnobSpec[] = [
  { id: "knob_pump1",               dialId: "knob_pump1_dial",               cx: 258, cy: 332, d: 40, r: 26, nativeAngle: -39.2, min: 0, max: 120, step: 1, lcdId: "value_pump1_spm" },
  { id: "knob_pump2",               dialId: "knob_pump2_dial",               cx: 258, cy: 446, d: 40, r: 26, nativeAngle: -39.2, min: 0, max: 120, step: 1, lcdId: "value_pump2_spm" },
  { id: "knob_hydraulic_regulator", dialId: "knob_hydraulic_regulator_dial", cx: 826, cy: 450, d: 62, r: 39, nativeAngle: -39.2 },
];

export const HOLD_LEVER_BUTTONS: readonly HoldLeverButtonSpec[] = [
  { id: "btn_choke_open",  bgId: "btn_open_bg_default",  labelId: "btn_open_label",  cx: 384, cy: 390, targetDeg: -45 },
  { id: "btn_choke_close", bgId: "btn_close_bg_default", labelId: "btn_close_label", cx: 640, cy: 394, targetDeg: 45 },
];

export const SILVER_BUTTON_SPECS: readonly SilverButtonSpec[] = [
  { id: "btn_pump1_minus5",   bgId: "btn_bg_default",       labelId: "btn_text",        cx: 245, cy: 372, knobId: "knob_pump1", delta: -5 },
  { id: "btn_pump1_plus5",    bgId: "btn_bg_default_2",     labelId: "btn_text_2",      cx: 271, cy: 372, knobId: "knob_pump1", delta: 5 },
  { id: "btn_pump2_minus5",   bgId: "btn_bg_default_3",     labelId: "btn_text_3",      cx: 245, cy: 486, knobId: "knob_pump2", delta: -5 },
  { id: "btn_pump2_plus5",    bgId: "btn_bg_default_4",     labelId: "btn_text_4",      cx: 271, cy: 486, knobId: "knob_pump2", delta: 5 },
  { id: "btn_regulator_fast", bgId: "btn_fast_bg_default",  labelId: "btn_fast_label",  cx: 791, cy: 501 },
  { id: "btn_regulator_slow", bgId: "btn_slow_bg_default",  labelId: "btn_slow_label",  cx: 861, cy: 501 },
];
