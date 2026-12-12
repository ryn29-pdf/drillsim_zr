use std::time::Duration;

use dashmap::DashMap;
use shared_types::{SimCommand, SimConfig, TelemetryFrame};
use sim_core::SimEngine;
use tokio::sync::{broadcast, mpsc, watch};
use tracing::{debug, info};

#[derive(Clone)]
pub struct SessionHandle {
    pub cmd_tx: mpsc::Sender<SimCommand>,
    pub telemetry_tx: broadcast::Sender<TelemetryFrame>,
    pub snapshot_rx: watch::Receiver<TelemetryFrame>,
}

impl SessionHandle {
    pub async fn send_command(&self, cmd: SimCommand) -> Result<(), String> {
        self.cmd_tx
            .send(cmd)
            .await
            .map_err(|err| format!("simulation loop closed: {err}"))
    }

    pub fn current_snapshot(&self) -> TelemetryFrame {
        self.snapshot_rx.borrow().clone()
    }
}

pub struct SessionManager {
    sessions: DashMap<String, SessionHandle>,
}

impl SessionManager {
    pub fn new() -> Self {
        Self {
            sessions: DashMap::new(),
        }
    }

    pub fn get(&self, session_id: &str) -> Option<SessionHandle> {
        self.sessions.get(session_id).map(|entry| entry.value().clone())
    }

    pub fn get_or_create(&self, session_id: impl Into<String>, config: SimConfig) -> SessionHandle {
        let id = session_id.into();
        if let Some(existing) = self.sessions.get(&id) {
            return existing.value().clone();
        }

        let handle = spawn_session_actor(id.clone(), config);
        self.sessions.insert(id, handle.clone());
        handle
    }
}

fn spawn_session_actor(session_id: String, config: SimConfig) -> SessionHandle {
    let mut engine = SimEngine::new(session_id.clone(), config);
    let initial = engine.snapshot();

    let (cmd_tx, mut cmd_rx) = mpsc::channel::<SimCommand>(64);
    let (telemetry_tx, _) = broadcast::channel::<TelemetryFrame>(64);
    let (snapshot_tx, snapshot_rx) = watch::channel::<TelemetryFrame>(initial);

    let telemetry_tx_loop = telemetry_tx.clone();
    let actor_session_id = session_id.clone();

    tokio::spawn(async move {
        info!(session_id = %actor_session_id, "started simulation actor loop at 10 Hz");
        let mut ticker = tokio::time::interval(Duration::from_millis(100));
        ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);

        loop {
            tokio::select! {
                maybe_cmd = cmd_rx.recv() => {
                    match maybe_cmd {
                        Some(cmd) => {
                            debug!(session_id = %actor_session_id, ?cmd, "applying simulation command");
                            engine.apply_command(cmd);
                            let snap = engine.snapshot();
                            let _ = snapshot_tx.send(snap.clone());
                            let _ = telemetry_tx_loop.send(snap);
                        }
                        None => {
                            info!(session_id = %actor_session_id, "command channel closed; stopping simulation actor");
                            break;
                        }
                    }
                }
                _ = ticker.tick() => {
                    engine.step(0.1);
                    let snap = engine.snapshot();
                    let _ = snapshot_tx.send(snap.clone());
                    let _ = telemetry_tx_loop.send(snap);
                }
            }
        }
    });

    SessionHandle {
        cmd_tx,
        telemetry_tx,
        snapshot_rx,
    }
}
