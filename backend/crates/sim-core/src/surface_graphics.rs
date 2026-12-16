#[derive(Debug, Clone)]
pub struct SurfaceGraphicsState {
    pub bit_depth_ft: f64,
    pub block_position_ft: f64,
    pub hook_speed_ft_min: f64,
    pub rotary_rpm: f64,
    pub hook_load_klbs: f64,
    pub wob_klbs: f64,
    hole_bottom_ft: f64,
}

impl SurfaceGraphicsState {
    pub fn new(md_ft: f64) -> Self {
        Self {
            bit_depth_ft: md_ft,
            block_position_ft: 24.0,
            hook_speed_ft_min: 0.0,
            rotary_rpm: 0.0,
            hook_load_klbs: 245.0,
            wob_klbs: 0.0,
            hole_bottom_ft: md_ft,
        }
    }

    pub fn set_controls(&mut self, hook_speed_ft_min: f64, rotary_rpm: f64) {
        self.hook_speed_ft_min = hook_speed_ft_min.clamp(-60.0, 60.0);
        self.rotary_rpm = rotary_rpm.clamp(0.0, 180.0);
    }

    pub fn step(&mut self, dt_sec: f64) {
        let delta_ft = (self.hook_speed_ft_min / 60.0) * dt_sec;
        self.block_position_ft = (self.block_position_ft - delta_ft).clamp(0.0, 90.0);
        self.bit_depth_ft = (self.bit_depth_ft + delta_ft).clamp(0.0, self.hole_bottom_ft + 250.0);

        let on_bottom = (self.bit_depth_ft - self.hole_bottom_ft).abs() < 2.0;
        if on_bottom && self.rotary_rpm > 0.0 {
            self.wob_klbs = 22.0 + (self.rotary_rpm / 180.0) * 12.0;
            self.hook_load_klbs = 245.0 - self.wob_klbs;
        } else {
            self.wob_klbs = 0.0;
            self.hook_load_klbs = 245.0 + (self.hook_speed_ft_min * -0.15);
        }
    }
}
