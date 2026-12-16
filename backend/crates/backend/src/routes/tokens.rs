use std::net::IpAddr;

use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{
    routes::auth::{json_error, require_auth, ApiError},
    state::AppState,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudentTokenDto {
    pub id: String,
    pub group_label: String,
    pub code: String,
    pub used_count: i32,
    pub max_students: i32,
    pub active: bool,
    pub allowed_ip: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTokenRequest {
    pub group_label: String,
    pub max_students: i32,
    pub allowed_ip: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTokenIpRequest {
    pub allowed_ip: String,
}

fn require_token_manager(role: &str) -> Result<(), (StatusCode, Json<ApiError>)> {
    if role == "admin" || role == "instructor" {
        Ok(())
    } else {
        Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins and instructors can manage access tokens.",
        ))
    }
}

fn validate_allowed_ip(raw: &str) -> Result<String, (StatusCode, Json<ApiError>)> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Allowed IP address is required.",
        ));
    }
    let parsed = trimmed.parse::<IpAddr>().map_err(|_| {
        json_error(
            StatusCode::BAD_REQUEST,
            "Allowed IP must be a valid IPv4 or IPv6 address.",
        )
    })?;
    Ok(parsed.to_string())
}

fn generate_token_code(prefix: &str) -> String {
    let cleaned: String = prefix
        .to_uppercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .take(4)
        .collect();
    let tag = if cleaned.is_empty() {
        "RIG".to_string()
    } else {
        cleaned
    };
    let uuid_num = Uuid::new_v4().as_u128();
    let suffix = (uuid_num % 90) + 10;
    format!("DSZR-2026-{tag}{suffix}")
}

pub async fn list_tokens(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<StudentTokenDto>>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_token_manager(&auth.role)?;

    let rows: Vec<(String, String, String, i32, i32, bool, String)> = sqlx::query_as(
        "SELECT id, group_label, code, used_count, max_students, active, allowed_ip FROM tokens ORDER BY created_at DESC",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(
            |(id, group_label, code, used_count, max_students, active, allowed_ip)| StudentTokenDto {
                id,
                group_label,
                code,
                used_count,
                max_students,
                active,
                allowed_ip,
            },
        )
        .collect();

    Ok(Json(items))
}

pub async fn create_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateTokenRequest>,
) -> Result<(StatusCode, Json<StudentTokenDto>), (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_token_manager(&auth.role)?;

    let group_label = payload.group_label.trim().to_uppercase();
    if group_label.is_empty() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Rig or cohort label is required.",
        ));
    }
    if !(1..=200).contains(&payload.max_students) {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Student limit must be between 1 and 200.",
        ));
    }

    let allowed_ip = validate_allowed_ip(&payload.allowed_ip)?;
    let id = format!("tok-{}", Uuid::new_v4().simple());
    let code = generate_token_code(&group_label);
    let created_by = auth.user_id;

    sqlx::query(
        "INSERT INTO tokens (id, group_label, code, used_count, max_students, active, allowed_ip, created_by) VALUES (?, ?, ?, 0, ?, TRUE, ?, ?)",
    )
    .bind(&id)
    .bind(&group_label)
    .bind(&code)
    .bind(payload.max_students)
    .bind(&allowed_ip)
    .bind(&created_by)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(StudentTokenDto {
            id,
            group_label,
            code,
            used_count: 0,
            max_students: payload.max_students,
            active: true,
            allowed_ip,
        }),
    ))
}

pub async fn toggle_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<StudentTokenDto>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_token_manager(&auth.role)?;

    let existing: Option<(String, String, String, i32, i32, bool, String)> = sqlx::query_as(
        "SELECT id, group_label, code, used_count, max_students, active, allowed_ip FROM tokens WHERE id = ?",
    )
    .bind(&id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (id, group_label, code, used_count, max_students, active, allowed_ip) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    let next_active = !active;
    sqlx::query("UPDATE tokens SET active = ? WHERE id = ?")
        .bind(next_active)
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(StudentTokenDto {
        id,
        group_label,
        code,
        used_count,
        max_students,
        active: next_active,
        allowed_ip,
    }))
}

pub async fn update_token_ip(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateTokenIpRequest>,
) -> Result<Json<StudentTokenDto>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_token_manager(&auth.role)?;

    let existing: Option<(String, String, String, i32, i32, bool, String)> = sqlx::query_as(
        "SELECT id, group_label, code, used_count, max_students, active, allowed_ip FROM tokens WHERE id = ?",
    )
    .bind(&id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (id, group_label, code, used_count, max_students, active, _) =
        existing.ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    let allowed_ip = validate_allowed_ip(&payload.allowed_ip)?;

    sqlx::query("UPDATE tokens SET allowed_ip = ? WHERE id = ?")
        .bind(&allowed_ip)
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(StudentTokenDto {
        id,
        group_label,
        code,
        used_count,
        max_students,
        active,
        allowed_ip,
    }))
}

pub async fn reset_tokens(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<StudentTokenDto>>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_token_manager(&auth.role)?;

    sqlx::query("DELETE FROM tokens")
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let defaults = [
        ("tok-1", "RIG-A1", "DSZR-2026-A104", 18, 25, true),
        ("tok-2", "RIG-B2", "DSZR-2026-B208", 12, 20, true),
        ("tok-3", "KICK-04", "DSZR-2026-K412", 9, 15, true),
        ("tok-4", "BOP-09", "DSZR-2026-P901", 0, 20, false),
    ];

    for (id, group_label, code, used_count, max_students, active) in defaults {
        sqlx::query(
            "INSERT INTO tokens (id, group_label, code, used_count, max_students, active, allowed_ip, created_by) VALUES (?, ?, ?, ?, ?, ?, '127.0.0.1', NULL)",
        )
        .bind(id)
        .bind(group_label)
        .bind(code)
        .bind(used_count)
        .bind(max_students)
        .bind(active)
        .execute(&state.pool)
        .await
        .map_err(|err| {
            json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}"))
        })?;
    }

    list_tokens(State(state), headers).await
}
