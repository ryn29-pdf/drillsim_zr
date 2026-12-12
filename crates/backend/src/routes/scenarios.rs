use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::{DateTime, Utc};
use serde::Serialize;
use serde_json::Value;
use shared_types::SimConfig;
use sqlx::MySqlPool;

use crate::{
    routes::auth::{json_error, ApiError},
    state::AppState,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenarioDto {
    pub id: String,
    pub name: String,
    pub depth_ft: String,
    pub mud_weight_ppg: String,
    pub difficulty: String,
    pub enabled: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityDto {
    pub id: String,
    pub scenario: String,
    pub session_id: String,
    pub trainee_label: String,
    pub date: String,
    pub time: String,
    pub score: String,
    pub status: String,
}

pub async fn load_latest_sim_config(pool: &MySqlPool) -> SimConfig {
    let row: Option<(String,)> = sqlx::query_as(
        "SELECT config_json FROM exercise_configs ORDER BY updated_at DESC LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .ok()
    .flatten();

    let Some((raw_json,)) = row else {
        return SimConfig::default();
    };
    let Ok(val) = serde_json::from_str::<Value>(&raw_json) else {
        return SimConfig::default();
    };

    let parse_num = |key: &str, fallback: f64| -> f64 {
        val.get(key)
            .and_then(|v| v.as_str())
            .and_then(|s| s.trim().parse::<f64>().ok())
            .filter(|n| n.is_finite() && *n > 0.0)
            .unwrap_or(fallback)
    };

    let defaults = SimConfig::default();
    SimConfig {
        tvd_ft: parse_num("tvdFt", defaults.tvd_ft),
        md_ft: parse_num("mdFt", defaults.md_ft),
        mud_weight_ppg: parse_num("mudWeightPpg", defaults.mud_weight_ppg),
        pore_pressure_ppg: parse_num("porePressurePpg", defaults.pore_pressure_ppg),
        fracture_gradient_ppg: parse_num("fractureGradientPpg", defaults.fracture_gradient_ppg),
        kick_intensity_psi: parse_num("kickIntensityPsi", defaults.kick_intensity_psi),
        active_pit_bbl: parse_num("activePitBbl", defaults.active_pit_bbl),
        pump1_output_bbl: parse_num("pump1OutputBbl", defaults.pump1_output_bbl),
        pump2_output_bbl: parse_num("pump2OutputBbl", defaults.pump2_output_bbl),
        choke_line_friction_psi: parse_num("chokeLineFrictionPsi", defaults.choke_line_friction_psi),
        accumulator_initial_psi: parse_num("accumulatorPsi", defaults.accumulator_initial_psi),
    }
}

pub async fn list_scenarios(
    State(state): State<AppState>,
) -> Result<Json<Vec<ScenarioDto>>, (StatusCode, Json<ApiError>)> {
    let rows: Vec<(String, String, String, String, String, bool)> = sqlx::query_as(
        "SELECT id, name, depth_ft, mud_weight_ppg, difficulty, enabled FROM scenarios ORDER BY id ASC",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(|(id, name, depth_ft, mud_weight_ppg, difficulty, enabled)| ScenarioDto {
            id,
            name,
            depth_ft,
            mud_weight_ppg,
            difficulty,
            enabled,
        })
        .collect();

    Ok(Json(items))
}

pub async fn toggle_scenario(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ScenarioDto>, (StatusCode, Json<ApiError>)> {
    let existing: Option<(String, String, String, String, String, bool)> = sqlx::query_as(
        "SELECT id, name, depth_ft, mud_weight_ppg, difficulty, enabled FROM scenarios WHERE id = ?",
    )
    .bind(&id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (id, name, depth_ft, mud_weight_ppg, difficulty, enabled) =
        existing.ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Scenario not found."))?;

    let next_enabled = !enabled;
    sqlx::query("UPDATE scenarios SET enabled = ? WHERE id = ?")
        .bind(next_enabled)
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(ScenarioDto {
        id,
        name,
        depth_ft,
        mud_weight_ppg,
        difficulty,
        enabled: next_enabled,
    }))
}

pub async fn list_activities(
    State(state): State<AppState>,
) -> Result<Json<Vec<ActivityDto>>, (StatusCode, Json<ApiError>)> {
    let rows: Vec<(String, String, String, String, i32, String, DateTime<Utc>)> = sqlx::query_as(
        "SELECT id, scenario_name, session_code, trainee_label, score_pct, status, started_at FROM sim_sessions ORDER BY started_at DESC LIMIT 30",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(
            |(id, scenario, session_id, trainee_label, score_pct, status, started_at)| {
                ActivityDto {
                    id,
                    scenario,
                    session_id,
                    trainee_label,
                    date: started_at.format("%d %b, %Y").to_string(),
                    time: started_at.format("%I:%M %p").to_string(),
                    score: format!("{score_pct}%"),
                    status,
                }
            },
        )
        .collect();

    Ok(Json(items))
}

pub async fn get_exercise_config(
    State(state): State<AppState>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    let row: Option<(String,)> = sqlx::query_as(
        "SELECT config_json FROM exercise_configs ORDER BY updated_at DESC LIMIT 1",
    )
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let Some((raw_json,)) = row else {
        return Err(json_error(
            StatusCode::NOT_FOUND,
            "No exercise configuration found.",
        ));
    };

    let parsed: Value = serde_json::from_str(&raw_json).map_err(|err| {
        json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Invalid stored config JSON: {err}"),
        )
    })?;

    Ok(Json(parsed))
}

pub async fn save_exercise_config(
    State(state): State<AppState>,
    Json(config): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    if !config.is_object() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Exercise config payload must be a JSON object.",
        ));
    }

    let serialized = serde_json::to_string(&config).map_err(|err| {
        json_error(StatusCode::BAD_REQUEST, format!("Invalid JSON payload: {err}"))
    })?;

    sqlx::query(
        "INSERT INTO exercise_configs (id, name, config_json) VALUES ('cfg-default', 'Default Exercise Config', ?) ON DUPLICATE KEY UPDATE config_json = VALUES(config_json)",
    )
    .bind(serialized)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(config))
}
