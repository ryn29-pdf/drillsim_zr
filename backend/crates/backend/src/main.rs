mod db;
mod routes;
mod session;
mod state;

use std::{net::SocketAddr, sync::Arc};

use axum::{
    extract::State,
    http::StatusCode,
    routing::{get, patch, post},
    Json, Router,
};
use serde::Serialize;
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    routes::{auth, campuses, scenarios, tokens, ws},
    session::SessionManager,
    state::AppState,
};

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    database: &'static str,
    service: &'static str,
}

async fn health_check(State(state): State<AppState>) -> (StatusCode, Json<HealthResponse>) {
    let db_ok = sqlx::query("SELECT 1").execute(&state.pool).await.is_ok();
    let status = if db_ok {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };
    (
        status,
        Json(HealthResponse {
            status: if db_ok { "ok" } else { "degraded" },
            database: if db_ok { "connected" } else { "disconnected" },
            service: "drillsim-backend",
        }),
    )
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "drillsim_backend=debug,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "mysql://root@127.0.0.1:3306/drillsim-zr".to_string());
    let addr_raw = std::env::var("BACKEND_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".to_string());
    let addr: SocketAddr = addr_raw.parse()?;

    let db_target = database_url
        .rsplit_once('@')
        .map(|(_, host_and_db)| host_and_db)
        .unwrap_or("configured database");
    info!("connecting to MariaDB at {}", db_target);
    let pool = db::connect_and_migrate(&database_url).await?;
    info!("MariaDB connected and migrations applied");

    let state = AppState {
        pool,
        sessions: Arc::new(SessionManager::new()),
    };

    let app = Router::new()
        .route("/api/health", get(health_check))
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/student-token", post(auth::login_student_token))
        .route("/api/auth/logout", post(auth::logout))
        .route("/api/auth/me", get(auth::get_me))
        .route(
            "/api/campuses",
            get(campuses::list_campuses).post(campuses::create_campus),
        )
        .route(
            "/api/campuses/{id}",
            patch(campuses::update_campus).delete(campuses::delete_campus),
        )
        .route(
            "/api/campuses/{id}/logo",
            get(campuses::get_campus_logo)
                .put(campuses::upload_campus_logo)
                .delete(campuses::delete_campus_logo),
        )
        .route(
            "/api/campuses/{id}/instructors",
            get(campuses::list_campus_instructors).post(campuses::create_campus_instructor),
        )
        .route(
            "/api/campuses/{id}/instructors/assign",
            post(campuses::assign_instructor),
        )
        .route(
            "/api/campuses/{id}/instructors/{user_id}",
            patch(campuses::update_instructor).delete(campuses::delete_instructor),
        )
        .route(
            "/api/campuses/{id}/instructors/{user_id}/toggle",
            patch(campuses::toggle_instructor),
        )
        .route(
            "/api/campuses/{id}/instructors/{user_id}/unassign",
            patch(campuses::unassign_instructor),
        )
        .route(
            "/api/instructors/unassigned",
            get(campuses::list_unassigned_instructors),
        )
        .route("/api/instructor/campus", get(campuses::get_my_campus))
        .route("/api/tokens", get(tokens::list_tokens).post(tokens::create_token))
        .route("/api/tokens/reset", post(tokens::reset_tokens))
        .route("/api/tokens/{id}/toggle", patch(tokens::toggle_token))
        .route("/api/tokens/{id}/ip", patch(tokens::update_token_ip))
        .route("/api/scenarios", get(scenarios::list_scenarios))
        .route("/api/scenarios/{id}/toggle", patch(scenarios::toggle_scenario))
        .route("/api/activities", get(scenarios::list_activities))
        .route(
            "/api/exercise-config",
            get(scenarios::get_exercise_config).put(scenarios::save_exercise_config),
        )
        .route("/api/sessions/{id}/telemetry", get(ws::get_telemetry))
        .route("/ws/sessions/{id}", get(ws::ws_session))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    info!("drillsim-backend listening on http://{}", addr);
    axum::serve(listener, app.into_make_service_with_connect_info::<SocketAddr>()).await?;

    Ok(())
}
