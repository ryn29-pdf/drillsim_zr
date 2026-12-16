use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, State,
    },
    response::IntoResponse,
    Json,
};
use futures_util::{SinkExt, StreamExt};
use shared_types::{SimCommand, TelemetryFrame};
use tracing::{debug, warn};

use crate::{routes::scenarios::load_latest_sim_config, state::AppState};

pub async fn get_telemetry(
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> Json<TelemetryFrame> {
    let handle = match state.sessions.get(&session_id) {
        Some(h) => h,
        None => {
            let config = load_latest_sim_config(&state.pool).await;
            state.sessions.get_or_create(session_id, config)
        }
    };
    Json(handle.current_snapshot())
}

pub async fn ws_session(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
    Path(session_id): Path<String>,
) -> impl IntoResponse {
    let config = load_latest_sim_config(&state.pool).await;
    let handle = state.sessions.get_or_create(session_id.clone(), config);
    ws.on_upgrade(move |socket| handle_socket(socket, session_id, handle))
}

async fn handle_socket(
    socket: WebSocket,
    session_id: String,
    handle: crate::session::SessionHandle,
) {
    let (mut sender, mut receiver) = socket.split();

    // Send initial telemetry frame immediately on connection
    if let Ok(initial_json) = serde_json::to_string(&handle.current_snapshot()) {
        if sender.send(Message::Text(initial_json.into())).await.is_err() {
            return;
        }
    }

    let mut telemetry_rx = handle.telemetry_tx.subscribe();
    let sid_out = session_id.clone();

    let mut send_task = tokio::spawn(async move {
        loop {
            match telemetry_rx.recv().await {
                Ok(frame) => {
                    let Ok(payload) = serde_json::to_string(&frame) else {
                        continue;
                    };
                    if sender.send(Message::Text(payload.into())).await.is_err() {
                        break;
                    }
                }
                Err(tokio::sync::broadcast::error::RecvError::Lagged(skipped)) => {
                    debug!(session_id = %sid_out, skipped, "telemetry broadcast lagged");
                }
                Err(tokio::sync::broadcast::error::RecvError::Closed) => break,
            }
        }
    });

    let handle_in = handle.clone();
    let sid_in = session_id.clone();

    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            match msg {
                Message::Text(text) => match serde_json::from_str::<SimCommand>(&text) {
                    Ok(cmd) => {
                        if let Err(err) = handle_in.send_command(cmd).await {
                            warn!(session_id = %sid_in, %err, "failed to enqueue command");
                            break;
                        }
                    }
                    Err(err) => {
                        warn!(session_id = %sid_in, %err, raw = %text, "invalid SimCommand JSON");
                    }
                },
                Message::Close(_) => break,
                _ => {}
            }
        }
    });

    tokio::select! {
        _ = &mut send_task => recv_task.abort(),
        _ = &mut recv_task => send_task.abort(),
    }
}
