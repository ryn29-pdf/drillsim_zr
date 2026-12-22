use std::net::IpAddr;

use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::MySqlPool;

use crate::{
    routes::auth::{json_error, require_auth, ApiError},
    state::AppState,
};

const CAMPUS_TOKEN_LIMIT: i64 = 10;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StudentTokenDto {
    pub code: String,
    pub campus_id: String,
    pub campus_name: String,
    pub student_now: Option<String>,
    pub active: bool,
    pub allowed_ip: String,
    pub created_by: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTokenRequest {
    pub campus_id: String,
    pub allowed_ip: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTokenIpRequest {
    pub allowed_ip: String,
}

async fn require_admin(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<crate::routes::auth::AuthContext, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(state, headers).await?;
    if auth.role != "admin" {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins can manage access tokens.",
        ));
    }
    Ok(auth)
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

async fn fetch_token(
    pool: &MySqlPool,
    code: &str,
) -> Result<Option<StudentTokenDto>, sqlx::Error> {
    let row: Option<(String, String, String, Option<String>, bool, String, Option<String>)> =
        sqlx::query_as(
            "SELECT t.code, t.campus_id, c.name, t.student_now, t.active, t.allowed_ip, u.username FROM tokens t JOIN campuses c ON c.id = t.campus_id LEFT JOIN users u ON u.id = t.created_by WHERE t.code = ?",
        )
        .bind(code)
        .fetch_optional(pool)
        .await?;

    Ok(row.map(
        |(code, campus_id, campus_name, student_now, active, allowed_ip, created_by)| {
            StudentTokenDto {
                code,
                campus_id,
                campus_name,
                student_now,
                active,
                allowed_ip,
                created_by,
            }
        },
    ))
}

pub async fn list_tokens(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<StudentTokenDto>>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;

    type TokenRow = (String, String, String, Option<String>, bool, String, Option<String>);

    let rows: Vec<TokenRow> = if auth.role == "admin" {
        sqlx::query_as(
            "SELECT t.code, t.campus_id, c.name, t.student_now, t.active, t.allowed_ip, u.username FROM tokens t JOIN campuses c ON c.id = t.campus_id LEFT JOIN users u ON u.id = t.created_by ORDER BY t.created_at DESC, t.code ASC",
        )
        .fetch_all(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
    } else if auth.role == "instructor" {
        let Some(user_id) = auth.user_id.as_deref() else {
            return Err(json_error(
                StatusCode::UNAUTHORIZED,
                "Session expired or invalid.",
            ));
        };
        let user: Option<(Option<String>,)> = sqlx::query_as(
            "SELECT campus_id FROM users WHERE id = ? AND role_id = 'instructor'",
        )
        .bind(user_id)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

        let Some((Some(campus_id),)) = user else {
            return Ok(Json(Vec::new()));
        };

        sqlx::query_as(
            "SELECT t.code, t.campus_id, c.name, t.student_now, t.active, t.allowed_ip, u.username FROM tokens t JOIN campuses c ON c.id = t.campus_id LEFT JOIN users u ON u.id = t.created_by WHERE t.campus_id = ? ORDER BY t.created_at DESC, t.code ASC",
        )
        .bind(campus_id)
        .fetch_all(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
    } else {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins and instructors can view access tokens.",
        ));
    };

    let items = rows
        .into_iter()
        .map(
            |(code, campus_id, campus_name, student_now, active, allowed_ip, created_by)| {
                StudentTokenDto {
                    code,
                    campus_id,
                    campus_name,
                    student_now,
                    active,
                    allowed_ip,
                    created_by,
                }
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
    let auth = require_admin(&state, &headers).await?;

    let campus_id = payload.campus_id.trim().to_string();
    if campus_id.is_empty() {
        return Err(json_error(StatusCode::BAD_REQUEST, "Campus is required."));
    }
    let allowed_ip = validate_allowed_ip(&payload.allowed_ip)?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus: Option<(String, Option<String>)> =
        sqlx::query_as("SELECT name, code FROM campuses WHERE id = ? FOR UPDATE")
            .bind(&campus_id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let Some((campus_name, code_opt)) = campus else {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus not found."));
    };
    let Some(campus_code) = code_opt.filter(|value| !value.is_empty()) else {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Set the campus code (2-4 letters) before creating tokens.",
        ));
    };

    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM tokens WHERE campus_id = ?")
        .bind(&campus_id)
        .fetch_one(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if count.0 >= CAMPUS_TOKEN_LIMIT {
        return Err(json_error(
            StatusCode::CONFLICT,
            format!(
                "This campus has reached its maximum of {} access tokens.",
                CAMPUS_TOKEN_LIMIT
            ),
        ));
    }

    let existing_codes: Vec<(String,)> =
        sqlx::query_as("SELECT code FROM tokens WHERE campus_id = ?")
            .bind(&campus_id)
            .fetch_all(&mut *tx)
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    let prefix = format!("DS-{}-STD", campus_code.to_uppercase());
    let max_number = existing_codes
        .iter()
        .filter_map(|(code,)| {
            code.strip_prefix(&prefix)
                .and_then(|suffix| suffix.parse::<u32>().ok())
        })
        .max()
        .unwrap_or(0);
    let code = format!("{}{:02}", prefix, max_number + 1);
    let created_by_user = auth.user_id.clone();
    let created_by_username = auth.identifier;

    sqlx::query(
        "INSERT INTO tokens (code, campus_id, active, allowed_ip, created_by) VALUES (?, ?, TRUE, ?, ?)",
    )
    .bind(&code)
    .bind(&campus_id)
    .bind(&allowed_ip)
    .bind(&created_by_user)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(StudentTokenDto {
            code,
            campus_id,
            campus_name,
            student_now: None,
            active: true,
            allowed_ip,
            created_by: Some(created_by_username),
        }),
    ))
}

pub async fn toggle_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Result<Json<StudentTokenDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let existing = fetch_token(&state.pool, &code)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    let next_active = !existing.active;
    sqlx::query("UPDATE tokens SET active = ? WHERE code = ?")
        .bind(next_active)
        .bind(&code)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(StudentTokenDto {
        active: next_active,
        ..existing
    }))
}

pub async fn update_token_ip(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(code): Path<String>,
    Json(payload): Json<UpdateTokenIpRequest>,
) -> Result<Json<StudentTokenDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let existing = fetch_token(&state.pool, &code)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    let allowed_ip = validate_allowed_ip(&payload.allowed_ip)?;

    sqlx::query("UPDATE tokens SET allowed_ip = ? WHERE code = ?")
        .bind(&allowed_ip)
        .bind(&code)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(StudentTokenDto {
        allowed_ip,
        ..existing
    }))
}

pub async fn done_token(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Result<Json<StudentTokenDto>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    if auth.role != "admin" && auth.role != "instructor" {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins and instructors can finish token sessions.",
        ));
    }

    let token = fetch_token(&state.pool, &code)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    if auth.role == "instructor" {
        let Some(user_id) = auth.user_id.as_deref() else {
            return Err(json_error(
                StatusCode::UNAUTHORIZED,
                "Session expired or invalid.",
            ));
        };
        let user: Option<(Option<String>,)> = sqlx::query_as(
            "SELECT campus_id FROM users WHERE id = ? AND role_id = 'instructor'",
        )
        .bind(user_id)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

        let Some((Some(campus_id),)) = user else {
            return Err(json_error(
                StatusCode::FORBIDDEN,
                "You are not assigned to a campus.",
            ));
        };
        if campus_id != token.campus_id {
            return Err(json_error(
                StatusCode::FORBIDDEN,
                "You can only finish sessions for tokens in your campus.",
            ));
        }
    }

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    sqlx::query(
        "UPDATE sim_sessions SET status = 'Completed', ended_at = COALESCE(ended_at, CURRENT_TIMESTAMP) WHERE student_token_code = ? AND status = 'In Progress'",
    )
    .bind(&code)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    sqlx::query("UPDATE tokens SET student_now = NULL WHERE code = ?")
        .bind(&code)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let updated = fetch_token(&state.pool, &code)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Token not found."))?;

    Ok(Json(updated))
}

pub async fn reset_tokens(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<StudentTokenDto>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    sqlx::query("DELETE FROM tokens")
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(Vec::new()))
}
