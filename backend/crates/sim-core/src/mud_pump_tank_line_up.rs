use shared_types::SimConfig;

#[derive(Debug, Clone, Default)]
pub struct MudPumpTankLineUpState {
    pub pump1_spm: f64,
    pub pump2_spm: f64,
    pub total_strokes_f: f64,
}

impl MudPumpTankLineUpState {
    pub fn set_spm(&mut self, pump: u8, spm: f64) {
        let clamped = spm.clamp(0.0, 140.0);
        if pump == 1 {
            self.pump1_spm = clamped;
        } else if pump == 2 {
            self.pump2_spm = clamped;
        }
    }

    pub fn flow_gpm(&self, config: &SimConfig) -> f64 {
        let bbl_per_min =
            self.pump1_spm * config.pump1_output_bbl + self.pump2_spm * config.pump2_output_bbl;
        bbl_per_min * 42.0
    }

    pub fn circulating_friction_psi(&self, config: &SimConfig) -> f64 {
        let gpm = self.flow_gpm(config);
        if gpm <= 0.0 {
            return 0.0;
        }
        // Quadratic Darcy-like drop scaled by mud density
        let mw_factor = (config.mud_weight_ppg / 10.0).max(0.5);
        0.0052 * gpm * gpm * mw_factor
    }

    pub fn step(&mut self, dt_sec: f64) {
        let total_spm = self.pump1_spm + self.pump2_spm;
        self.total_strokes_f += (total_spm / 60.0) * dt_sec;
    }

    pub fn total_strokes(&self) -> u64 {
        self.total_strokes_f.floor() as u64
    }
}
