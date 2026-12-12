#[derive(Debug, Clone)]
pub struct AccumulatorState {
    pub accumulator_psi: f64,
    pub manifold_psi: f64,
    pub annular_psi: f64,
    pub charging: bool,
}

impl AccumulatorState {
    pub fn new(initial_psi: f64) -> Self {
        let clamped = initial_psi.clamp(0.0, 3000.0);
        Self {
            accumulator_psi: clamped,
            manifold_psi: clamped.min(1500.0),
            annular_psi: clamped.min(900.0),
            charging: false,
        }
    }

    pub fn consume_actuation(&mut self) {
        self.accumulator_psi = (self.accumulator_psi - 120.0).max(0.0);
        if self.accumulator_psi < 2700.0 {
            self.charging = true;
        }
        self.sync_regulated();
    }

    pub fn start_recharge(&mut self) {
        self.charging = true;
    }

    pub fn step(&mut self, dt_sec: f64) {
        if self.charging {
            self.accumulator_psi = (self.accumulator_psi + 85.0 * dt_sec).min(3000.0);
            if self.accumulator_psi >= 2999.5 {
                self.accumulator_psi = 3000.0;
                self.charging = false;
            }
        }
        self.sync_regulated();
    }

    fn sync_regulated(&mut self) {
        self.manifold_psi = self.accumulator_psi.min(1500.0);
        self.annular_psi = self.accumulator_psi.min(900.0);
    }
}
