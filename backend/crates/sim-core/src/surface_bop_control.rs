use shared_types::SurfaceBopControlValve;

#[derive(Debug, Clone)]
pub struct SurfaceBopControlState {
    pub annular_closed: bool,
    pub upper_ram_closed: bool,
    pub lower_ram_closed: bool,
    pub blind_ram_closed: bool,
    pub kill_valve_open: bool,
    pub choke_valve_open: bool,
}

impl Default for SurfaceBopControlState {
    fn default() -> Self {
        Self {
            annular_closed: false,
            upper_ram_closed: false,
            lower_ram_closed: false,
            blind_ram_closed: false,
            kill_valve_open: false,
            choke_valve_open: false,
        }
    }
}

impl SurfaceBopControlState {
    pub fn set_valve(&mut self, valve: SurfaceBopControlValve, closed: bool) -> bool {
        let changed = match valve {
            SurfaceBopControlValve::Annular => {
                let c = self.annular_closed != closed;
                self.annular_closed = closed;
                c
            }
            SurfaceBopControlValve::UpperPipeRam => {
                let c = self.upper_ram_closed != closed;
                self.upper_ram_closed = closed;
                c
            }
            SurfaceBopControlValve::LowerPipeRam => {
                let c = self.lower_ram_closed != closed;
                self.lower_ram_closed = closed;
                c
            }
            SurfaceBopControlValve::BlindShearRam => {
                let c = self.blind_ram_closed != closed;
                self.blind_ram_closed = closed;
                c
            }
            SurfaceBopControlValve::KillValve => {
                let open = !closed;
                let c = self.kill_valve_open != open;
                self.kill_valve_open = open;
                c
            }
            SurfaceBopControlValve::ChokeValve => {
                let open = !closed;
                let c = self.choke_valve_open != open;
                self.choke_valve_open = open;
                c
            }
        };
        changed
    }

    pub fn is_shut_in(&self) -> bool {
        self.annular_closed
            || self.upper_ram_closed
            || self.lower_ram_closed
            || self.blind_ram_closed
    }
}
