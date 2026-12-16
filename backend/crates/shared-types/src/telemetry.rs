use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AlarmLevel {
    Normal,
    Warning,
    Critical,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TelemetryFrame {
    pub session_id: String,
    pub sim_time_sec: f64,
    pub paused: bool,

    // Surface Graphics
    pub bit_depth_ft: f64,
    pub block_position_ft: f64,
    pub hook_load_klbs: f64,
    pub wob_klbs: f64,
    pub rotary_rpm: f64,

    // Mud pumps
    pub pump1_spm: f64,
    pub pump2_spm: f64,
    pub total_flow_gpm: f64,
    pub total_strokes: u64,
    pub standpipe_pressure_psi: f64,

    // Accumulator
    pub accumulator_psi: f64,
    pub manifold_psi: f64,
    pub annular_psi: f64,
    pub charging: bool,

    // BOP stack
    pub annular_closed: bool,
    pub upper_ram_closed: bool,
    pub lower_ram_closed: bool,
    pub blind_ram_closed: bool,
    pub kill_valve_open: bool,
    pub choke_valve_open: bool,
    pub well_shut_in: bool,

    // Choke & Remote Choke Control Panel
    pub choke_opening_pct: f64,
    pub remote_choke_control_panel_active: bool,
    pub casing_pressure_psi: f64,
    pub drillpipe_pressure_psi: f64,

    // Wellbore & Data
    pub mud_weight_ppg: f64,
    pub hydrostatic_psi: f64,
    pub bottomhole_pressure_psi: f64,
    pub formation_pressure_psi: f64,
    pub pit_volume_bbl: f64,
    pub pit_gain_bbl: f64,
    pub kick_active: bool,
    pub alarm_level: AlarmLevel,
    pub alarm_message: String,
}
