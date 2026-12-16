use shared_types::{AlarmLevel, SimConfig};

#[derive(Debug, Clone)]
pub struct WellState {
    pub pit_volume_bbl: f64,
    pub pit_gain_bbl: f64,
    pub injected_kick_psi: f64,
    pub casing_pressure_psi: f64,
    pub drillpipe_pressure_psi: f64,
    pub standpipe_pressure_psi: f64,
    pub bottomhole_pressure_psi: f64,
    pub hydrostatic_psi: f64,
    pub formation_pressure_psi: f64,
    pub kick_active: bool,
}

impl WellState {
    pub fn new(config: &SimConfig) -> Self {
        let hydrostatic = Self::calc_hydrostatic(config.mud_weight_ppg, config.tvd_ft);
        let formation = Self::calc_hydrostatic(config.pore_pressure_ppg, config.tvd_ft);
        Self {
            pit_volume_bbl: config.active_pit_bbl,
            pit_gain_bbl: 0.0,
            injected_kick_psi: 0.0,
            casing_pressure_psi: 0.0,
            drillpipe_pressure_psi: 0.0,
            standpipe_pressure_psi: 0.0,
            bottomhole_pressure_psi: hydrostatic,
            hydrostatic_psi: hydrostatic,
            formation_pressure_psi: formation,
            kick_active: false,
        }
    }

    pub fn calc_hydrostatic(mud_weight_ppg: f64, tvd_ft: f64) -> f64 {
        0.052 * mud_weight_ppg * tvd_ft
    }

    pub fn inject_kick(&mut self, intensity_psi: f64) {
        self.injected_kick_psi = (self.injected_kick_psi + intensity_psi.max(0.0)).min(2500.0);
        self.kick_active = self.injected_kick_psi > 0.0;
    }

    pub fn step(
        &mut self,
        config: &SimConfig,
        dt_sec: f64,
        circulating_friction_psi: f64,
        choke_backpressure_psi: f64,
        shut_in: bool,
        choke_valve_open: bool,
    ) {
        self.hydrostatic_psi = Self::calc_hydrostatic(config.mud_weight_ppg, config.tvd_ft);
        let base_formation = Self::calc_hydrostatic(config.pore_pressure_ppg, config.tvd_ft);
        self.formation_pressure_psi = base_formation + self.injected_kick_psi;

        let annular_friction = circulating_friction_psi * 0.14;
        let underbalance = (self.formation_pressure_psi - (self.hydrostatic_psi + annular_friction)).max(0.0);

        if shut_in && !choke_valve_open {
            // Closed-in well stabilizes to formation pressure minus hydrostatic (SIDPP/SICP)
            let target_sidpp = (self.formation_pressure_psi - self.hydrostatic_psi).max(0.0);
            let target_sicp = target_sidpp + (self.pit_gain_bbl * 12.5).min(450.0);
            let blend = (1.8 * dt_sec).min(1.0);
            self.drillpipe_pressure_psi += (target_sidpp - self.drillpipe_pressure_psi) * blend;
            self.casing_pressure_psi += (target_sicp - self.casing_pressure_psi) * blend;
            self.bottomhole_pressure_psi = self.hydrostatic_psi + self.casing_pressure_psi;
            self.standpipe_pressure_psi = circulating_friction_psi + self.drillpipe_pressure_psi;
            self.kick_active = target_sidpp > 0.0 || self.pit_gain_bbl > 0.5;
            return;
        }

        if underbalance > 5.0 {
            self.kick_active = true;
            let gain_rate_bbl_per_sec = (underbalance / 350.0) * 0.45;
            self.pit_gain_bbl += gain_rate_bbl_per_sec * dt_sec;
            self.pit_volume_bbl = config.active_pit_bbl + self.pit_gain_bbl;
        } else {
            self.kick_active = self.pit_gain_bbl > 0.5 && self.injected_kick_psi > 0.0;
        }

        let target_casing = if shut_in && choke_valve_open {
            choke_backpressure_psi
        } else {
            0.0
        };
        self.casing_pressure_psi = target_casing;
        self.drillpipe_pressure_psi = circulating_friction_psi + target_casing;
        self.standpipe_pressure_psi = circulating_friction_psi + target_casing;
        self.bottomhole_pressure_psi =
            self.hydrostatic_psi + annular_friction + self.casing_pressure_psi;
    }

    pub fn alarm_status(&self, accumulator_psi: f64, well_shut_in: bool) -> (AlarmLevel, String) {
        if self.pit_gain_bbl >= 10.0 {
            return (
                AlarmLevel::Critical,
                format!("CRITICAL: Pit gain {:.1} bbl detected. Close BOP immediately.", self.pit_gain_bbl),
            );
        }
        if accumulator_psi < 1200.0 {
            return (
                AlarmLevel::Critical,
                format!("CRITICAL: Low accumulator pressure ({:.0} psi). Recharge now.", accumulator_psi),
            );
        }
        if self.kick_active && !well_shut_in {
            return (
                AlarmLevel::Warning,
                format!("WARNING: Influx active (Pit gain +{:.1} bbl).", self.pit_gain_bbl),
            );
        }
        if well_shut_in {
            return (
                AlarmLevel::Normal,
                format!(
                    "Well shut in. SIDPP {:.0} psi / SICP {:.0} psi.",
                    self.drillpipe_pressure_psi, self.casing_pressure_psi
                ),
            );
        }
        (AlarmLevel::Normal, "All drilling systems nominal.".to_string())
    }
}
