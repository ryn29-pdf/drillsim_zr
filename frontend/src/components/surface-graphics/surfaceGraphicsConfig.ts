import type {
  StandpipeAndChokeManifoldsValveId,
  StandpipeAndChokeManifoldsValveState,
} from "../standpipe-and-choke-manifolds/standpipeAndChokeManifoldsConfig";

export type SurfaceGraphicsRigMode = "tds" | "kelly";

export const MINI_VALVE_OPEN_COLOR = "#00FF00";
export const MINI_VALVE_CLOSED_COLOR = "#585858";

export const MANIFOLD_MINI_VALVE_MAP: Readonly<Record<StandpipeAndChokeManifoldsValveId, string>> = {
  // Standpipe manifold (9 valves)
  valve_sp_bleed: "v_sp_bleed",
  valve_sp_top: "v_sp_riser_top",
  valve_sp_mp1: "v_sp_mp1",
  valve_sp_choke_drop: "v_sp_choke",
  valve_sp_kill_drop: "v_sp_kill",
  valve_sp_mp2: "v_sp_mp2",
  valve_sp_mid_left: "v_sp_hdr_left",
  valve_sp_mid_center: "v_sp_hdr_mid",
  valve_sp_mid_right: "v_sp_hdr_right",
  // Choke manifold (10 valves)
  valve_cm_left_upper: "v_cm_c1_upper",
  valve_cm_left_mid: "v_cm_c1_mid",
  valve_cm_left_lower: "v_cm_c1_lower",
  valve_cm_mid_upper: "v_cm_c2_upper",
  valve_cm_mid_mid: "v_cm_c2_mid",
  valve_cm_mid_lower: "v_cm_c2_lower",
  valve_cm_right_upper: "v_cm_c3_upper",
  valve_cm_right_mid: "v_cm_c3_mid",
  valve_cm_right_lower: "v_cm_c3_lower",
  valve_cm_cross_lower: "v_cm_cross_mid",
};

export interface SurfaceGraphicsAlarmConfig {
  boxRect: readonly [number, number, number, number];
  pivotX: number;
  pivotY: number;
  minL: number;
  maxL: number;
  minH: number;
  maxH: number;
  zeroL: number;
  zeroH: number;
  blackBase: number;
  blueBase: number;
  redBase: number;
  swId: string;
  swPx: number;
  swPy: number;
}

export interface SurfaceGraphicsChannelItem {
  id: string;
  label: string;
  shortTitle: string;
  unit: string;
  maxLabel: string;
}

export interface SurfaceGraphicsCallbacks {
  onRigModeChange?: (mode: SurfaceGraphicsRigMode) => void;
  onRotaryRpmChange?: (rpm: number) => void;
  onPumpSpmChange?: (pump: 1 | 2, spm: number) => void;
  onSlipsChange?: (slipsIn: boolean) => void;
  onAutoDrillChange?: (on: boolean) => void;
  onReset?: () => void;
  onOpenManifolds?: () => void;
}

export interface SurfaceGraphicsController {
  setRigMode: (mode: SurfaceGraphicsRigMode) => void;
  setManifoldValves: (
    valves: Partial<Record<StandpipeAndChokeManifoldsValveId, StandpipeAndChokeManifoldsValveState>>
  ) => void;
  destroy: () => void;
}

export const SVG_BTN_CENTERS: Readonly<Record<string, readonly [number, number]>> = {
  btn_hoist: [126, 437.5],
  btn_install_bop: [223.5, 437.5],
  btn_slips_in: [306, 437.5],
  btn_add_remove_stand: [404.5, 437.5],
  btn_lower: [126, 486.5],
  btn_connect_tds: [262.5, 486.5],
  btn_add_remove_single: [404.5, 486.5],
  btn_rotary_tds_speed: [137.5, 543],
  btn_pump1_control: [268.5, 543],
  btn_pump2_control: [398.5, 543],
  btn_auto_driller: [268, 376],
  btn_show_trip_strip: [398.5, 376],
  btn_zoom_hook_load: [507.5, 518.5],
  btn_zoom_wob: [589.5, 518.5],
  btn_log_data_display: [548.5, 556],
};

export const STRIP_CHANNELS: readonly SurfaceGraphicsChannelItem[] = [
  { id: "btn_ch_drillpipe_pressure", label: "Drillpipe Pressure", shortTitle: "DP Press", unit: "psi", maxLabel: "5000" },
  { id: "btn_ch_casing_pressure", label: "Casing Pressure", shortTitle: "Csg Press", unit: "psi", maxLabel: "5000" },
  { id: "btn_ch_mud_volume", label: "Mud Volume", shortTitle: "Mud Vol", unit: "bbl", maxLabel: "1000" },
  { id: "btn_ch_pit_deviation", label: "Pit Deviation", shortTitle: "Pit Dev", unit: "bbl", maxLabel: "50" },
  { id: "btn_ch_hook_load", label: "Hook Load", shortTitle: "Hook Load", unit: "lb", maxLabel: "1000000" },
  { id: "btn_ch_wob", label: "WOB", shortTitle: "WOB", unit: "lb", maxLabel: "200000" },
  { id: "btn_ch_trip_tank_volume", label: "Trip Tank Volume", shortTitle: "Trip Vol", unit: "bbl", maxLabel: "100" },
  { id: "btn_ch_strip_tank_volume", label: "Strip Tank Volume", shortTitle: "Strip Vol", unit: "bbl", maxLabel: "100" },
  { id: "btn_ch_tds_torque", label: "TDS Torque", shortTitle: "TDS Trq", unit: "ft lb", maxLabel: "40000" },
  { id: "btn_ch_rotary_torque", label: "Rotary Torque", shortTitle: "Rot Trq", unit: "ft lb", maxLabel: "40000" },
  { id: "btn_ch_rop", label: "ROP", shortTitle: "ROP", unit: "ft/hr", maxLabel: "300" },
  { id: "btn_ch_return_flow", label: "Return Flow", shortTitle: "Ret Flow", unit: "%", maxLabel: "100" },
  { id: "btn_ch_choke_position", label: "Choke Position", shortTitle: "Choke Pos", unit: "%", maxLabel: "100" },
  { id: "btn_ch_spm", label: "SPM", shortTitle: "SPM", unit: "spm", maxLabel: "200" },
];

export const TDS_MOVE_IDS: readonly string[] = [
  "drillpipe_assembly",
  "tds_carriage",
  "traveling_block",
  "pin_1",
  "pin_2",
  "pin_3",
  "pin_4",
  "pin_5",
  "pin_6",
  "tds_upper_unit",
  "tds_metallic_handler",
  "tds_elevator",
];

export const TDS_MIN_Y = -132;
export const TDS_MAX_Y = 175;
export const TDS_SPEED_PX_PER_SEC = 18;

export const RETURN_FLOW_ALARM_CONFIG: SurfaceGraphicsAlarmConfig = {
  boxRect: [134, 42, 132, 137],
  pivotX: 200,
  pivotY: 110,
  minL: -119,
  maxL: 151,
  minH: -152,
  maxH: 118,
  zeroL: -119,
  zeroH: -152,
  blackBase: -135,
  blueBase: -16,
  redBase: 17,
  swId: "switch_inhibit_left",
  swPx: 100,
  swPy: 79,
};

export const PIT_DEVIATION_ALARM_CONFIG: SurfaceGraphicsAlarmConfig = {
  boxRect: [270, 42, 132, 137],
  pivotX: 336,
  pivotY: 110,
  minL: -120,
  maxL: 150,
  minH: -150,
  maxH: 120,
  zeroL: 15,
  zeroH: -15,
  blackBase: 0,
  blueBase: -15,
  redBase: 15,
  swId: "switch_inhibit_right",
  swPx: 434,
  swPy: 79,
};

export const PRESSABLE_REMAINING_BUTTON_IDS: readonly string[] = [
  "btn_hoist",
  "btn_lower",
  "btn_install_bop",
  "btn_slips_in",
  "btn_add_remove_stand",
  "btn_connect_tds",
  "btn_add_remove_single",
  "btn_zoom_hook_load",
  "btn_zoom_wob",
  "btn_log_data_display",
];
