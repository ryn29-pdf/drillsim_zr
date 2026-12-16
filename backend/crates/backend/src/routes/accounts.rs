use axum::{
    http::{HeaderMap, StatusCode},
    extract::State,
    Json,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{
    db::hash_password,
    routes::auth::{json_error, require_auth, ApiError},
    state::AppState,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountDto {
    pub id: String,
    pub username: String,
    pub display_name: String,
    pub role: String,
    pub active: bool,
    pub created_by: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateAccountRequest {
    pub username: String,
    pub display_name: Option<String>,
    pub password: String,
    pub role: String,
}

fn require_account_manager(role: &str) -> Result<(), (StatusCode, Json<ApiError>)> {
    if role == "admin" || role == "instructor" {
        Ok(())
    } else {
        Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins and instructors can manage accounts.",
        ))
    }
}

pub async fn list_accounts(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<AccountDto>>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_account_manager(&auth.role)?;

    type AccountRow = (String, String, String, String, bool, Option<String>, DateTime<Utc>);

    let rows: Vec<AccountRow> = if auth.role == "admin" {
        sqlx::query_as(
            "SELECT u.id, u.username, u.display_name, r.id, u.active, u.created_by, u.created_at FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.created_at DESC, u.username ASC",
        )
        .fetch_all(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
    } else {
        sqlx::query_as(
            "SELECT u.id, u.username, u.display_name, r.id, u.active, u.created_by, u.created_at FROM users u JOIN roles r ON r.id = u.role_id WHERE r.id = 'student' ORDER BY u.created_at DESC, u.username ASC",
        )
        .fetch_all(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
    };

    let items = rows
        .into_iter()
        .map(
            |(id, username, display_name, role, active, created_by, created_at)| AccountDto {
                id,
                username,
                display_name,
                role,
                active,
                created_by,
                created_at: created_at.to_rfc3339(),
            },
        )
        .collect();

    Ok(Json(items))
}

pub async fn create_account(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateAccountRequest>,
) -> Result<(StatusCode, Json<AccountDto>), (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    require_account_manager(&auth.role)?;

    let requested_role = payload.role.trim().to_lowercase();
    if !matches!(requested_role.as_str(), "admin" | "instructor" | "student") {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Role must be admin, instructor, or student.",
        ));
    }

    if auth.role == "instructor" && requested_role != "student" {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Instructors can only create student accounts.",
        ));
    }

    let username = payload.username.trim().to_string();
    let username_valid = (3..=64).contains(&username.len())
        && username
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'));
    if !username_valid {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Username must be 3-64 characters using letters, numbers, dots, underscores, or hyphens.",
        ));
    }

    let display_name = payload
        .display_name
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| username.clone());
    if display_name.chars().count() > 120 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Display name must be 120 characters or fewer.",
        ));
    }

    if payload.password.chars().count() < 8 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Password must be at least 8 characters.",
        ));
    }
    if payload.password.chars().count() > 128 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Password must be 128 characters or fewer.",
        ));
    }

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE username = ?")
        .bind(&username)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "That username is already taken.",
        ));
    }

    let password_hash = hash_password(&payload.password)
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, err))?;
    let id = format!("usr-{}", Uuid::new_v4().simple());
    let created_by = auth.user_id.clone();

    sqlx::query(
        "INSERT INTO users (id, username, display_name, password_hash, role_id, active, created_by) VALUES (?, ?, ?, ?, ?, TRUE, ?)",
    )
    .bind(&id)
    .bind(&username)
    .bind(&display_name)
    .bind(&password_hash)
    .bind(&requested_role)
    .bind(&created_by)
    .execute(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(AccountDto {
            id,
            username,
            display_name,
            role: requested_role,
            active: true,
            created_by,
            created_at: Utc::now().to_rfc3339(),
        }),
    ))
}
