use argon2::{
    password_hash::{PasswordHash, PasswordVerifier},
    Argon2,
};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    Json,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{routes::scenarios::load_latest_sim_config, state::AppState};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StudentTokenRequest {
    pub token: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthSessionDto {
    pub role: String,
    pub display_name: String,
    pub identifier: String,
    pub logged_in_at: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginResponse {
    pub auth_token: String,
    pub sim_session_id: Option<String>,
    pub session: AuthSessionDto,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiError {
    pub error: String,
}

pub fn json_error(status: StatusCode, msg: impl Into<String>) -> (StatusCode, Json<ApiError>) {
    (status, Json(ApiError { error: msg.into() }))
}

fn extract_bearer(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(axum::http::header::AUTHORIZATION)?.to_str().ok()?;
    raw.strip_prefix("Bearer ").map(|s| s.trim().to_string())
}

pub async fn login_instructor(
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<LoginResponse>, (StatusCode, Json<ApiError>)> {
    let username = payload.username.trim();
    if username.is_empty() || payload.password.is_empty() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Username and password are required.",
        ));
    }

    let row: Option<(String, String, String, String, String)> = sqlx::query_as(
        "SELECT id, username, display_name, password_hash, role FROM users WHERE username = ?",
    )
    .bind(username)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (user_id, db_username, display_name, password_hash, role) = match row {
        Some(r) => r,
        None => {
            return Err(json_error(
                StatusCode::UNAUTHORIZED,
                "Invalid username or password.",
            ));
        }
    };

    let parsed_hash = PasswordHash::new(&password_hash)
        .map_err(|_| json_error(StatusCode::INTERNAL_SERVER_ERROR, "Stored password hash is invalid."))?;

    if Argon2::default()
        .verify_password(payload.password.as_bytes(), &parsed_hash)
        .is_err()
    {
        return Err(json_error(
            StatusCode::UNAUTHORIZED,
            "Invalid username or password.",
        ));
    }

    let auth_token = Uuid::new_v4().to_string();
    let logged_in_at = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO auth_sessions (token, user_id, role, display_name, identifier) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(&auth_token)
    .bind(&user_id)
    .bind(&role)
    .bind(&display_name)
    .bind(&db_username)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(LoginResponse {
        auth_token,
        sim_session_id: None,
        session: AuthSessionDto {
            role,
            display_name,
            identifier: db_username,
            logged_in_at,
        },
    }))
}

pub async fn login_student_token(
    State(state): State<AppState>,
    Json(payload): Json<StudentTokenRequest>,
) -> Result<Json<LoginResponse>, (StatusCode, Json<ApiError>)> {
    let clean_token = payload.token.trim().to_uppercase();
    if clean_token.is_empty() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Access token is required.",
        ));
    }

    let row: Option<(String, String, String, i32, i32, bool)> = sqlx::query_as(
        "SELECT id, group_label, code, used_count, max_students, active FROM student_tokens WHERE code = ?",
    )
    .bind(&clean_token)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (token_id, group_label, code, used_count, max_students, active) = match row {
        Some(r) => r,
        None => {
            return Err(json_error(
                StatusCode::NOT_FOUND,
                "Access token not found. Please check with your instructor.",
            ));
        }
    };

    if !active {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "This access token has been deactivated by the instructor.",
        ));
    }

    if used_count >= max_students {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "This access token has reached its student capacity limit.",
        ));
    }

    let next_used = used_count + 1;
    sqlx::query("UPDATE student_tokens SET used_count = ? WHERE id = ?")
        .bind(next_used)
        .bind(&token_id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let sim_session_id = format!("sim-{}", Uuid::new_v4().simple());
    let session_code = format!("SIM_{:06}", (next_used * 100 + 140) % 999999);
    let trainee_label = format!("Trainee #{:03}", next_used);

    sqlx::query(
        "INSERT INTO sim_sessions (id, session_code, scenario_name, student_token_code, trainee_label, score_pct, status) VALUES (?, ?, ?, ?, ?, 0, 'In Progress')",
    )
    .bind(&sim_session_id)
    .bind(&session_code)
    .bind("Kick Detection Drill")
    .bind(&code)
    .bind(&trainee_label)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let sim_config = load_latest_sim_config(&state.pool).await;
    state.sessions.get_or_create(sim_session_id.clone(), sim_config);

    let auth_token = Uuid::new_v4().to_string();
    let display_name = format!("{group_label} ({trainee_label})");
    let logged_in_at = Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO auth_sessions (token, student_token_id, sim_session_id, role, display_name, identifier) VALUES (?, ?, ?, 'student', ?, ?)",
    )
    .bind(&auth_token)
    .bind(&token_id)
    .bind(&sim_session_id)
    .bind(&display_name)
    .bind(&code)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(LoginResponse {
        auth_token,
        sim_session_id: Some(sim_session_id),
        session: AuthSessionDto {
            role: "student".to_string(),
            display_name,
            identifier: code,
            logged_in_at,
        },
    }))
}

pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<StatusCode, (StatusCode, Json<ApiError>)> {
    if let Some(token) = extract_bearer(&headers) {
        sqlx::query("DELETE FROM auth_sessions WHERE token = ?")
            .bind(token)
            .execute(&state.pool)
            .await
            .map_err(|err| {
                json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}"))
            })?;
    }
    Ok(StatusCode::NO_CONTENT)
}

pub async fn get_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<LoginResponse>, (StatusCode, Json<ApiError>)> {
    let token = extract_bearer(&headers)
        .ok_or_else(|| json_error(StatusCode::UNAUTHORIZED, "Missing authorization token."))?;

    let row: Option<(Option<String>, String, String, String, chrono::DateTime<Utc>)> =
        sqlx::query_as(
            "SELECT sim_session_id, role, display_name, identifier, created_at FROM auth_sessions WHERE token = ?",
        )
        .bind(&token)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| {
            json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}"))
        })?;

    let (sim_session_id, role, display_name, identifier, created_at) = row
        .ok_or_else(|| json_error(StatusCode::UNAUTHORIZED, "Session expired or invalid."))?;

    if let Some(ref sid) = sim_session_id {
        if state.sessions.get(sid).is_none() {
            let sim_config = load_latest_sim_config(&state.pool).await;
            state.sessions.get_or_create(sid.clone(), sim_config);
        }
    }

    Ok(Json(LoginResponse {
        auth_token: token,
        sim_session_id,
        session: AuthSessionDto {
            role,
            display_name,
            identifier,
            logged_in_at: created_at.to_rfc3339(),
        },
    }))
}
