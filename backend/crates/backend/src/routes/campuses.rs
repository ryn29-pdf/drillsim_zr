use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::MySqlPool;
use uuid::Uuid;

use crate::{
    db::hash_password,
    routes::auth::{json_error, require_auth, ApiError, AuthContext},
    state::AppState,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CampusDto {
    pub id: String,
    pub name: String,
    pub max_instructors: i32,
    pub instructor_count: i32,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstructorDto {
    pub id: String,
    pub username: String,
    pub display_name: String,
    pub active: bool,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateCampusRequest {
    pub name: String,
    pub max_instructors: i32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCampusRequest {
    pub name: Option<String>,
    pub max_instructors: Option<i32>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateInstructorRequest {
    pub username: String,
    pub display_name: Option<String>,
    pub password: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssignInstructorRequest {
    pub user_id: String,
}

async fn require_admin(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<AuthContext, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(state, headers).await?;
    if auth.role != "admin" {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Only admins can manage campuses.",
        ));
    }
    Ok(auth)
}

fn validate_campus_name(raw: &str) -> Result<String, (StatusCode, Json<ApiError>)> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Campus name is required.",
        ));
    }
    if trimmed.chars().count() > 120 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Campus name must be 120 characters or fewer.",
        ));
    }
    Ok(trimmed.to_string())
}

fn validate_max_instructors(value: i32) -> Result<(), (StatusCode, Json<ApiError>)> {
    if !(1..=100).contains(&value) {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Maximum instructors must be between 1 and 100.",
        ));
    }
    Ok(())
}

fn validate_username(raw: &str) -> Result<String, (StatusCode, Json<ApiError>)> {
    let username = raw.trim().to_string();
    let valid = (3..=64).contains(&username.len())
        && username
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'));
    if !valid {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Username must be 3-64 characters using letters, numbers, dots, underscores, or hyphens.",
        ));
    }
    Ok(username)
}

fn validate_password(password: &str) -> Result<(), (StatusCode, Json<ApiError>)> {
    let length = password.chars().count();
    if length < 8 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Password must be at least 8 characters.",
        ));
    }
    if length > 128 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Password must be 128 characters or fewer.",
        ));
    }
    Ok(())
}

async fn instructor_count(pool: &MySqlPool, campus_id: &str) -> Result<i64, sqlx::Error> {
    let count: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM users WHERE campus_id = ? AND role_id = 'instructor'",
    )
    .bind(campus_id)
    .fetch_one(pool)
    .await?;
    Ok(count.0)
}

pub async fn list_campuses(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CampusDto>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let rows: Vec<(String, String, i32, i64)> = sqlx::query_as(
        "SELECT c.id, c.name, c.max_instructors, (SELECT COUNT(*) FROM users u WHERE u.campus_id = c.id AND u.role_id = 'instructor') FROM campuses c ORDER BY c.name ASC",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(|(id, name, max_instructors, count)| CampusDto {
            id,
            name,
            max_instructors,
            instructor_count: count as i32,
        })
        .collect();

    Ok(Json(items))
}

pub async fn create_campus(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateCampusRequest>,
) -> Result<(StatusCode, Json<CampusDto>), (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let name = validate_campus_name(&payload.name)?;
    validate_max_instructors(payload.max_instructors)?;

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE name = ?")
        .bind(&name)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "A campus with that name already exists.",
        ));
    }

    let id = format!("cmp-{}", Uuid::new_v4().simple());
    sqlx::query("INSERT INTO campuses (id, name, max_instructors) VALUES (?, ?, ?)")
        .bind(&id)
        .bind(&name)
        .bind(payload.max_instructors)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(CampusDto {
            id,
            name,
            max_instructors: payload.max_instructors,
            instructor_count: 0,
        }),
    ))
}

pub async fn update_campus(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateCampusRequest>,
) -> Result<Json<CampusDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let existing: Option<(String, i32)> = sqlx::query_as(
        "SELECT name, max_instructors FROM campuses WHERE id = ? FOR UPDATE",
    )
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (current_name, current_max) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    let next_name = match payload.name.as_deref() {
        Some(value) => validate_campus_name(value)?,
        None => current_name,
    };
    let next_max = payload.max_instructors.unwrap_or(current_max);
    validate_max_instructors(next_max)?;

    let count: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM users WHERE campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if next_max < count.0 as i32 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            format!(
                "Maximum instructors cannot be lower than the current instructor count ({}).",
                count.0
            ),
        ));
    }

    let duplicate: Option<(String,)> =
        sqlx::query_as("SELECT id FROM campuses WHERE name = ? AND id <> ?")
            .bind(&next_name)
            .bind(&id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if duplicate.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "A campus with that name already exists.",
        ));
    }

    sqlx::query("UPDATE campuses SET name = ?, max_instructors = ? WHERE id = ?")
        .bind(&next_name)
        .bind(next_max)
        .bind(&id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(CampusDto {
        id,
        name: next_name,
        max_instructors: next_max,
        instructor_count: count.0 as i32,
    }))
}

pub async fn delete_campus(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<StatusCode, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE id = ? FOR UPDATE")
        .bind(&id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_none() {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus not found."));
    }

    let count: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM users WHERE campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if count.0 > 0 {
        return Err(json_error(
            StatusCode::CONFLICT,
            "Cannot delete a campus that still has instructors. Unassign its instructors first.",
        ));
    }

    sqlx::query("DELETE FROM campuses WHERE id = ?")
        .bind(&id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_campus_instructors(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Vec<InstructorDto>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let campus: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE id = ?")
        .bind(&id)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if campus.is_none() {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus not found."));
    }

    let rows: Vec<(String, String, String, bool, DateTime<Utc>)> = sqlx::query_as(
        "SELECT id, username, display_name, active, created_at FROM users WHERE campus_id = ? AND role_id = 'instructor' ORDER BY display_name ASC, username ASC",
    )
    .bind(&id)
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(|(id, username, display_name, active, created_at)| InstructorDto {
            id,
            username,
            display_name,
            active,
            created_at: created_at.to_rfc3339(),
        })
        .collect();

    Ok(Json(items))
}

pub async fn create_campus_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<CreateInstructorRequest>,
) -> Result<(StatusCode, Json<InstructorDto>), (StatusCode, Json<ApiError>)> {
    let auth = require_admin(&state, &headers).await?;

    let username = validate_username(&payload.username)?;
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
    validate_password(&payload.password)?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus: Option<(i32,)> = sqlx::query_as(
        "SELECT max_instructors FROM campuses WHERE id = ? FOR UPDATE",
    )
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    let (max_instructors,) = campus
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    let count: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM users WHERE campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if count.0 >= max_instructors as i64 {
        return Err(json_error(
            StatusCode::CONFLICT,
            format!(
                "This campus has reached its maximum number of instructors ({}).",
                max_instructors
            ),
        ));
    }

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE username = ?")
        .bind(&username)
        .fetch_optional(&mut *tx)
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
    let user_id = format!("usr-{}", Uuid::new_v4().simple());
    let created_at = Utc::now();

    sqlx::query(
        "INSERT INTO users (id, username, display_name, password_hash, role_id, campus_id, active, created_by) VALUES (?, ?, ?, ?, 'instructor', ?, TRUE, ?)",
    )
    .bind(&user_id)
    .bind(&username)
    .bind(&display_name)
    .bind(&password_hash)
    .bind(&id)
    .bind(&auth.user_id)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(InstructorDto {
            id: user_id,
            username,
            display_name,
            active: true,
            created_at: created_at.to_rfc3339(),
        }),
    ))
}

pub async fn toggle_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, user_id)): Path<(String, String)>,
) -> Result<Json<InstructorDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let existing: Option<(String, String, String, bool, DateTime<Utc>)> = sqlx::query_as(
        "SELECT id, username, display_name, active, created_at FROM users WHERE id = ? AND campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&user_id)
    .bind(&id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (id, username, display_name, active, created_at) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Instructor not found in this campus."))?;

    let next_active = !active;
    sqlx::query("UPDATE users SET active = ? WHERE id = ?")
        .bind(next_active)
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(InstructorDto {
        id,
        username,
        display_name,
        active: next_active,
        created_at: created_at.to_rfc3339(),
    }))
}

pub async fn unassign_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, user_id)): Path<(String, String)>,
) -> Result<Json<InstructorDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let existing: Option<(String, String, String, bool, DateTime<Utc>)> = sqlx::query_as(
        "SELECT id, username, display_name, active, created_at FROM users WHERE id = ? AND campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&user_id)
    .bind(&id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (id, username, display_name, active, created_at) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Instructor not found in this campus."))?;

    sqlx::query("UPDATE users SET campus_id = NULL WHERE id = ?")
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(InstructorDto {
        id,
        username,
        display_name,
        active,
        created_at: created_at.to_rfc3339(),
    }))
}

pub async fn list_unassigned_instructors(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<InstructorDto>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let rows: Vec<(String, String, String, bool, DateTime<Utc>)> = sqlx::query_as(
        "SELECT id, username, display_name, active, created_at FROM users WHERE role_id = 'instructor' AND campus_id IS NULL ORDER BY username ASC",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(|(id, username, display_name, active, created_at)| InstructorDto {
            id,
            username,
            display_name,
            active,
            created_at: created_at.to_rfc3339(),
        })
        .collect();

    Ok(Json(items))
}

pub async fn assign_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<AssignInstructorRequest>,
) -> Result<Json<InstructorDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus: Option<(i32,)> = sqlx::query_as(
        "SELECT max_instructors FROM campuses WHERE id = ? FOR UPDATE",
    )
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    let (max_instructors,) = campus
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    let existing: Option<(String, String, String, bool, DateTime<Utc>, Option<String>)> = sqlx::query_as(
        "SELECT id, username, display_name, active, created_at, campus_id FROM users WHERE id = ? AND role_id = 'instructor'",
    )
    .bind(&payload.user_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (user_id, username, display_name, active, created_at, current_campus) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Instructor account not found."))?;

    if current_campus.as_deref() == Some(id.as_str()) {
        tx.commit()
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
        return Ok(Json(InstructorDto {
            id: user_id,
            username,
            display_name,
            active,
            created_at: created_at.to_rfc3339(),
        }));
    }

    if current_campus.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "This instructor is already assigned to another campus. Unassign them first.",
        ));
    }

    let count: (i64,) = sqlx::query_as(
        "SELECT COUNT(*) FROM users WHERE campus_id = ? AND role_id = 'instructor'",
    )
    .bind(&id)
    .fetch_one(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if count.0 >= max_instructors as i64 {
        return Err(json_error(
            StatusCode::CONFLICT,
            format!(
                "This campus has reached its maximum number of instructors ({}).",
                max_instructors
            ),
        ));
    }

    sqlx::query("UPDATE users SET campus_id = ? WHERE id = ?")
        .bind(&id)
        .bind(&user_id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(InstructorDto {
        id: user_id,
        username,
        display_name,
        active,
        created_at: created_at.to_rfc3339(),
    }))
}
