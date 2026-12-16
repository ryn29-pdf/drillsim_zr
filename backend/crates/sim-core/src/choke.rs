#[derive(Debug, Clone)]
pub struct ChokeState {
    pub opening_pct: f64,
    pub remote_choke_control_panel_active: bool,
}

impl Default for ChokeState {
    fn default() -> Self {
        Self {
            opening_pct: 100.0,
            remote_choke_control_panel_active: false,
        }
    }
}

impl ChokeState {
    pub fn set_opening(&mut self, percent: f64) {
        self.opening_pct = percent.clamp(0.0, 100.0);
    }

    pub fn set_remote_choke_control_panel(&mut self, remote_active: bool, opening_percent: f64) {
        self.remote_choke_control_panel_active = remote_active;
        self.opening_pct = opening_percent.clamp(0.0, 100.0);
    }

    pub fn backpressure_psi(&self, flow_gpm: f64, shut_in: bool, choke_valve_open: bool) -> f64 {
        if !shut_in {
            return 0.0;
        }
        if !choke_valve_open || self.opening_pct <= 1.0 {
            return if flow_gpm > 0.0 { 1250.0 } else { 0.0 };
        }
        // Smaller choke opening produces higher backpressure proportional to flow squared
        let restriction = ((100.0 - self.opening_pct) / 100.0).powi(2);
        let flow_factor = (flow_gpm / 250.0).powi(2);
        (restriction * 950.0 * flow_factor).min(2500.0)
    }
}
