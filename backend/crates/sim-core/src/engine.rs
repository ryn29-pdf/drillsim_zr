use shared_types::{SimCommand, SimConfig, TelemetryFrame};

use crate::{
    accumulator::AccumulatorState,
    bop::BopState,
    choke::ChokeState,
    surface_graphics::SurfaceGraphicsState,
    mudpump::MudPumpState,
    well::WellState,
};

#[derive(Debug, Clone)]
pub struct SimEngine {
    session_id: String,
    config: SimConfig,
    sim_time_sec: f64,
    paused: bool,
    surface_graphics: SurfaceGraphicsState,
    mudpump: MudPumpState,
    accumulator: AccumulatorState,
    bop: BopState,
    choke: ChokeState,
    well: WellState,
}

impl SimEngine {
    pub fn new(session_id: impl Into<String>, config: SimConfig) -> Self {
        let acc_init = config.accumulator_initial_psi;
        let md_ft = config.md_ft;
        let well = WellState::new(&config);
        Self {
            session_id: session_id.into(),
            config,
            sim_time_sec: 0.0,
            paused: false,
            surface_graphics: SurfaceGraphicsState::new(md_ft),
            mudpump: MudPumpState::default(),
            accumulator: AccumulatorState::new(acc_init),
            bop: BopState::default(),
            choke: ChokeState::default(),
            well,
        }
    }

    pub fn reset(&mut self) {
        let session_id = self.session_id.clone();
        let config = self.config.clone();
        *self = Self::new(session_id, config);
    }

    pub fn apply_command(&mut self, cmd: SimCommand) {
        match cmd {
            SimCommand::SetMudPumpSpm { pump, spm } => {
                self.mudpump.set_spm(pump, spm);
            }
            SimCommand::SetSurfaceGraphics {
                hook_speed_ft_min,
                rotary_rpm,
            } => {
                self.surface_graphics.set_controls(hook_speed_ft_min, rotary_rpm);
            }
            SimCommand::SetBopValve { valve, closed } => {
                if self.bop.set_valve(valve, closed) {
                    self.accumulator.consume_actuation();
                }
            }
            SimCommand::SetChokeOpening { percent } => {
                self.choke.set_opening(percent);
            }
            SimCommand::SetRemoteChokeControlPanelMode {
                remote_active,
                opening_percent,
            } => {
                self.choke.set_remote_choke_control_panel(remote_active, opening_percent);
            }
            SimCommand::RechargeAccumulator => {
                self.accumulator.start_recharge();
            }
            SimCommand::InjectKick { intensity_psi } => {
                let amount = if intensity_psi > 0.0 {
                    intensity_psi
                } else {
                    self.config.kick_intensity_psi
                };
                self.well.inject_kick(amount);
            }
            SimCommand::Pause { paused } => {
                self.paused = paused;
            }
            SimCommand::Reset => {
                self.reset();
            }
        }
    }

    pub fn step(&mut self, dt_sec: f64) {
        if self.paused || dt_sec <= 0.0 {
            return;
        }
        self.sim_time_sec += dt_sec;
        self.surface_graphics.step(dt_sec);
        self.mudpump.step(dt_sec);
        self.accumulator.step(dt_sec);

        let flow_gpm = self.mudpump.flow_gpm(&self.config);
        let circ_friction = self.mudpump.circulating_friction_psi(&self.config);
        let shut_in = self.bop.is_shut_in();
        let choke_bp = self
            .choke
            .backpressure_psi(flow_gpm, shut_in, self.bop.choke_valve_open);

        self.well.step(
            &self.config,
            dt_sec,
            circ_friction,
            choke_bp,
            shut_in,
            self.bop.choke_valve_open,
        );
    }

    pub fn snapshot(&self) -> TelemetryFrame {
        let shut_in = self.bop.is_shut_in();
        let (alarm_level, alarm_message) =
            self.well.alarm_status(self.accumulator.accumulator_psi, shut_in);

        TelemetryFrame {
            session_id: self.session_id.clone(),
            sim_time_sec: (self.sim_time_sec * 10.0).round() / 10.0,
            paused: self.paused,

            bit_depth_ft: self.surface_graphics.bit_depth_ft,
            block_position_ft: self.surface_graphics.block_position_ft,
            hook_load_klbs: self.surface_graphics.hook_load_klbs,
            wob_klbs: self.surface_graphics.wob_klbs,
            rotary_rpm: self.surface_graphics.rotary_rpm,

            pump1_spm: self.mudpump.pump1_spm,
            pump2_spm: self.mudpump.pump2_spm,
            total_flow_gpm: self.mudpump.flow_gpm(&self.config),
            total_strokes: self.mudpump.total_strokes(),
            standpipe_pressure_psi: self.well.standpipe_pressure_psi,

            accumulator_psi: self.accumulator.accumulator_psi,
            manifold_psi: self.accumulator.manifold_psi,
            annular_psi: self.accumulator.annular_psi,
            charging: self.accumulator.charging,

            annular_closed: self.bop.annular_closed,
            upper_ram_closed: self.bop.upper_ram_closed,
            lower_ram_closed: self.bop.lower_ram_closed,
            blind_ram_closed: self.bop.blind_ram_closed,
            kill_valve_open: self.bop.kill_valve_open,
            choke_valve_open: self.bop.choke_valve_open,
            well_shut_in: shut_in,

            choke_opening_pct: self.choke.opening_pct,
            remote_choke_control_panel_active: self.choke.remote_choke_control_panel_active,
            casing_pressure_psi: self.well.casing_pressure_psi,
            drillpipe_pressure_psi: self.well.drillpipe_pressure_psi,

            mud_weight_ppg: self.config.mud_weight_ppg,
            hydrostatic_psi: self.well.hydrostatic_psi,
            bottomhole_pressure_psi: self.well.bottomhole_pressure_psi,
            formation_pressure_psi: self.well.formation_pressure_psi,
            pit_volume_bbl: self.well.pit_volume_bbl,
            pit_gain_bbl: self.well.pit_gain_bbl,
            kick_active: self.well.kick_active,
            alarm_level,
            alarm_message,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use shared_types::{AlarmLevel, BopValve};

    #[test]
    fn hydrostatic_matches_api_formula() {
        let config = SimConfig::default();
        let engine = SimEngine::new("test-1", config.clone());
        let snap = engine.snapshot();
        let expected = 0.052 * config.mud_weight_ppg * config.tvd_ft;
        assert!((snap.hydrostatic_psi - expected).abs() < 1e-6);
    }

    #[test]
    fn mud_pump_spm_increases_flow_and_standpipe_pressure() {
        let mut engine = SimEngine::new("test-2", SimConfig::default());
        engine.apply_command(SimCommand::SetMudPumpSpm { pump: 1, spm: 60.0 });
        engine.step(1.0);
        let snap = engine.snapshot();
        assert!(snap.total_flow_gpm > 250.0);
        assert!(snap.standpipe_pressure_psi > 100.0);
        assert!(snap.total_strokes >= 1);
    }

    #[test]
    fn kick_injection_increases_pit_gain_and_triggers_alarm() {
        let mut engine = SimEngine::new("test-3", SimConfig::default());
        engine.apply_command(SimCommand::InjectKick {
            intensity_psi: 600.0,
        });
        for _ in 0..30 {
            engine.step(0.1);
        }
        let snap = engine.snapshot();
        assert!(snap.kick_active);
        assert!(snap.pit_gain_bbl > 0.5);
        assert_ne!(snap.alarm_level, AlarmLevel::Normal);
    }

    #[test]
    fn closing_bop_shuts_in_well_and_consumes_accumulator() {
        let mut engine = SimEngine::new("test-4", SimConfig::default());
        engine.apply_command(SimCommand::InjectKick {
            intensity_psi: 550.0,
        });
        for _ in 0..20 {
            engine.step(0.1);
        }
        let gain_before_shutin = engine.snapshot().pit_gain_bbl;

        engine.apply_command(SimCommand::SetBopValve {
            valve: BopValve::Annular,
            closed: true,
        });
        let acc_after_close = engine.snapshot().accumulator_psi;
        assert!(acc_after_close < 3000.0);

        for _ in 0..20 {
            engine.step(0.1);
        }
        let snap = engine.snapshot();
        assert!(snap.well_shut_in);
        assert!((snap.pit_gain_bbl - gain_before_shutin).abs() < 1e-6);
        assert!(snap.drillpipe_pressure_psi > 0.0);
        assert!(snap.casing_pressure_psi > 0.0);

        engine.apply_command(SimCommand::RechargeAccumulator);
        for _ in 0..40 {
            engine.step(0.1);
        }
        assert!(engine.snapshot().accumulator_psi > acc_after_close);
    }
}
