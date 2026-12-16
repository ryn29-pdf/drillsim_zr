use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SurfaceBopControlValve {
    Annular,
    UpperPipeRam,
    LowerPipeRam,
    BlindShearRam,
    KillValve,
    ChokeValve,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum SimCommand {
    SetMudPumpTankLineUpSpm {
        pump: u8,
        spm: f64,
    },
    SetSurfaceGraphics {
        hook_speed_ft_min: f64,
        rotary_rpm: f64,
    },
    SetSurfaceBopControlValve {
        valve: SurfaceBopControlValve,
        closed: bool,
    },
    SetChokeOpening {
        percent: f64,
    },
    SetRemoteChokeMode {
        remote_active: bool,
        opening_percent: f64,
    },
    RechargeAccumulator,
    InjectKick {
        intensity_psi: f64,
    },
    Pause {
        paused: bool,
    },
    Reset,
}
