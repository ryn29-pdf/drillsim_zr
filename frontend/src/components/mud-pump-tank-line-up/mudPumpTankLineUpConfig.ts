export type MudPumpScreenId = "main" | "active" | "reserve";

export type MudPumpValveId =
  | "valve_reserve_suction"
  | "valve_active_suction"
  | "valve_water_makeup";

export type MudPumpValveState = "open" | "closed";

export type MudPumpFlangeOrientation = "h" | "v";

export type MudPumpFocusTarget = "volume" | "weight";

export interface MudPumpFlangeSpec {
  p: "module_flanges" | MudPumpValveId;
  id: string;
  o: MudPumpFlangeOrientation;
  x: number;
  y: number;
}

export interface MudPumpValveSpec {
  id: MudPumpValveId;
  rotor: string;
  spokes: string;
  ring: string;
  hub: string;
  initial: MudPumpValveState;
}

export interface MudPumpBevelButtonSpec {
  id: string;
  tl: readonly [string, string];
  br: readonly [string, string];
}

export interface MudPumpTankLineUpStateSnapshot {
  screen: MudPumpScreenId;
  valves: Record<MudPumpValveId, MudPumpValveState>;
  transferPumpOn: boolean;
  autoDensityOn: boolean;
  activeFocus: MudPumpFocusTarget;
}

export interface MudPumpTankLineUpCallbacks {
  onScreenChange?: (screen: MudPumpScreenId) => void;
  onValveChange?: (id: MudPumpValveId, state: MudPumpValveState) => void;
  onTransferPumpChange?: (on: boolean) => void;
  onAutoDensityChange?: (on: boolean) => void;
}

export interface MudPumpTankLineUpController {
  showScreen: (screen: MudPumpScreenId) => void;
  setValve: (id: MudPumpValveId, state: MudPumpValveState) => void;
  toggleValve: (id: MudPumpValveId) => void;
  setTransferPump: (on: boolean) => void;
  setAutoDensity: (on: boolean) => void;
  getState: () => MudPumpTankLineUpStateSnapshot;
  destroy: () => void;
}

export const COLOR_OPEN = "#00FF00";
export const COLOR_CLOSED = "#585858";

export const FLANGE_SPECS: readonly MudPumpFlangeSpec[] = [
  { p: "module_flanges", id: "flange_res_top", o: "h", x: 204, y: 187.6 },
  { p: "module_flanges", id: "flange_res_top_2", o: "h", x: 438, y: 514 },
  { p: "module_flanges", id: "flange_res_top_3", o: "h", x: 438, y: 473.6 },
  { p: "module_flanges", id: "flange_res_top_4", o: "h", x: 204, y: 514 },
  { p: "module_flanges", id: "flange_res_top_5", o: "h", x: 204, y: 473.6 },
  { p: "module_flanges", id: "flange_res_top_6", o: "h", x: 759, y: 365 },
  { p: "module_flanges", id: "flange_res_top_7", o: "h", x: 759, y: 324.6 },
  { p: "module_flanges", id: "flange_res_top_8", o: "h", x: 759, y: 304 },
  { p: "module_flanges", id: "flange_res_top_9", o: "h", x: 556, y: 187.6 },
  { p: "module_flanges", id: "flange_res_top_10", o: "h", x: 438, y: 228 },
  { p: "module_flanges", id: "flange_res_top_11", o: "h", x: 438, y: 187.6 },
  { p: "module_flanges", id: "flange_res_top_12", o: "h", x: 292, y: 187.6 },
  { p: "module_flanges", id: "flange_res_top_13", o: "h", x: 204, y: 228 },
  { p: "module_flanges", id: "flange_res_left", o: "v", x: 192.6, y: 199 },
  { p: "module_flanges", id: "flange_res_left_2", o: "v", x: 467, y: 485 },
  { p: "module_flanges", id: "flange_res_left_3", o: "v", x: 426.6, y: 485 },
  { p: "module_flanges", id: "flange_res_left_4", o: "v", x: 233, y: 485 },
  { p: "module_flanges", id: "flange_res_left_5", o: "v", x: 192.6, y: 485 },
  { p: "module_flanges", id: "flange_res_left_6", o: "v", x: 788, y: 336 },
  { p: "module_flanges", id: "flange_res_left_7", o: "v", x: 747.6, y: 336 },
  { p: "module_flanges", id: "flange_res_left_8", o: "v", x: 585, y: 199 },
  { p: "module_flanges", id: "flange_res_left_9", o: "v", x: 544.6, y: 199 },
  { p: "module_flanges", id: "flange_res_left_10", o: "v", x: 467, y: 199 },
  { p: "module_flanges", id: "flange_res_left_11", o: "v", x: 426.6, y: 199 },
  { p: "module_flanges", id: "flange_res_left_12", o: "v", x: 321, y: 199 },
  { p: "module_flanges", id: "flange_res_left_13", o: "v", x: 280.6, y: 199 },
  { p: "module_flanges", id: "flange_res_left_14", o: "v", x: 233, y: 199 },
  { p: "valve_reserve_suction", id: "flange_top", o: "h", x: 204, y: 255.6 },
  { p: "valve_reserve_suction", id: "flange_bottom", o: "h", x: 204, y: 290 },
  { p: "valve_active_suction", id: "flange_top_2", o: "h", x: 438, y: 255.6 },
  { p: "valve_active_suction", id: "flange_bottom_2", o: "h", x: 438, y: 290 },
  { p: "valve_water_makeup", id: "flange_left", o: "v", x: 611.6, y: 336 },
  { p: "valve_water_makeup", id: "flange_right", o: "v", x: 646, y: 336 },
];

export const VALVE_SPECS: readonly MudPumpValveSpec[] = [
  {
    id: "valve_reserve_suction",
    rotor: "wheel_rotor",
    spokes: "wheel_spokes",
    ring: "wheel_ring",
    hub: "wheel_hub",
    initial: "closed",
  },
  {
    id: "valve_active_suction",
    rotor: "wheel_rotor_2",
    spokes: "wheel_spokes_2",
    ring: "wheel_ring_2",
    hub: "wheel_hub_2",
    initial: "open",
  },
  {
    id: "valve_water_makeup",
    rotor: "wheel_rotor_3",
    spokes: "wheel_spokes_3",
    ring: "wheel_ring_3",
    hub: "wheel_hub_3",
    initial: "closed",
  },
];

export const TRANSFER_PUMP_PARTS = [
  "pump_base",
  "pump_volute",
  "pump_nozzle_flange",
  "pump_hub",
] as const;

export const ACTIVE_BEVEL_BUTTONS: readonly MudPumpBevelButtonSpec[] = [
  { id: "btn_mud_volume", tl: ["hl_top", "hl_left"], br: ["sh_bot", "sh_right"] },
  { id: "btn_mud_weight", tl: ["hl_top_2", "hl_left_2"], br: ["sh_bot_2", "sh_right_2"] },
  { id: "btn_auto_density_control", tl: ["hl_top_3", "hl_left_3"], br: ["sh_bot_3", "sh_right_3"] },
  { id: "btn_dump", tl: ["hl_top_4", "hl_left_4"], br: ["sh_bot_4", "sh_right_4"] },
  { id: "btn_previous", tl: ["hl_top_5", "hl_left_5"], br: ["sh_bot_5", "sh_right_5"] },
];

export const RESERVE_BEVEL_BUTTONS: readonly MudPumpBevelButtonSpec[] = [
  { id: "btn_res_total_contents", tl: ["r_hl_top", "r_hl_left"], br: ["r_sh_bot", "r_sh_right"] },
  { id: "btn_res_mud_weight", tl: ["r_hl_top_2", "r_hl_left_2"], br: ["r_sh_bot_2", "r_sh_right_2"] },
  { id: "btn_res_previous", tl: ["r_hl_top_3", "r_hl_left_3"], br: ["r_sh_bot_3", "r_sh_right_3"] },
];
