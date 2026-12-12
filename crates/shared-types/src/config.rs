use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimConfig {
    pub tvd_ft: f64,
    pub md_ft: f64,
    pub mud_weight_ppg: f64,
    pub pore_pressure_ppg: f64,
    pub fracture_gradient_ppg: f64,
    pub kick_intensity_psi: f64,
    pub active_pit_bbl: f64,
    pub pump1_output_bbl: f64,
    pub pump2_output_bbl: f64,
    pub choke_line_friction_psi: f64,
    pub accumulator_initial_psi: f64,
}

impl Default for SimConfig {
    fn default() -> Self {
        Self {
            tvd_ft: 10200.0,
            md_ft: 10450.0,
            mud_weight_ppg: 11.6,
            pore_pressure_ppg: 11.2,
            fracture_gradient_ppg: 14.8,
            kick_intensity_psi: 350.0,
            active_pit_bbl: 650.0,
            pump1_output_bbl: 0.119,
            pump2_output_bbl: 0.119,
            choke_line_friction_psi: 180.0,
            accumulator_initial_psi: 3000.0,
        }
    }
}
