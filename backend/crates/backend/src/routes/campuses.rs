use axum::{
    extract::{Path, State},
    http::{header, HeaderMap, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use base64::{engine::general_purpose::STANDARD, Engine as _};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::MySqlPool;
use uuid::Uuid;

use crate::{
    db::hash_password,
    routes::auth::{json_error, require_auth, ApiError, AuthContext},
    state::AppState,
};

const MAX_LOGO_BYTES: usize = 2 * 1024 * 1024;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CampusDto {
    pub id: String,
    pub name: String,
    pub code: Option<String>,
    pub max_instructors: i32,
    pub instructor_count: i32,
    pub address: Option<String>,
    pub phone: Option<String>,
    pub has_logo: bool,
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
    pub code: String,
    pub max_instructors: i32,
    pub address: Option<String>,
    pub phone: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCampusRequest {
    pub name: Option<String>,
    pub code: Option<String>,
    pub max_instructors: Option<i32>,
    pub address: Option<String>,
    pub phone: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadLogoRequest {
    pub logo_data_url: String,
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
pub struct UpdateInstructorRequest {
    pub username: Option<String>,
    pub display_name: Option<String>,
    pub password: Option<String>,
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

fn validate_campus_code(raw: &str) -> Result<String, (StatusCode, Json<ApiError>)> {
    let code = raw.trim().to_uppercase();
    let valid = (2..=3).contains(&code.len()) && code.chars().all(|c| c.is_ascii_uppercase());
    if !valid {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Campus code must be 2-3 letters.",
        ));
    }
    Ok(code)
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

fn normalize_address(
    value: Option<String>,
) -> Result<Option<String>, (StatusCode, Json<ApiError>)> {
    let Some(raw) = value else {
        return Ok(None);
    };
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > 255 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Address must be 255 characters or fewer.",
        ));
    }
    Ok(Some(trimmed.to_string()))
}

fn normalize_phone(
    value: Option<String>,
) -> Result<Option<String>, (StatusCode, Json<ApiError>)> {
    let Some(raw) = value else {
        return Ok(None);
    };
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > 32 {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Phone number must be 32 characters or fewer.",
        ));
    }
    Ok(Some(trimmed.to_string()))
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

fn parse_logo_data_url(raw: &str) -> Result<(String, Vec<u8>), (StatusCode, Json<ApiError>)> {
    let trimmed = raw.trim();
    let (meta, payload) = trimmed
        .split_once(',')
        .ok_or_else(|| json_error(StatusCode::BAD_REQUEST, "Logo must be a base64 data URL."))?;
    let meta = meta
        .strip_prefix("data:")
        .ok_or_else(|| json_error(StatusCode::BAD_REQUEST, "Logo must be a base64 data URL."))?;
    let mut parts = meta.split(';');
    let mime = parts.next().unwrap_or("").trim().to_ascii_lowercase();
    if parts.next() != Some("base64") {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Logo must be a base64 data URL.",
        ));
    }
    let normalized_mime = match mime.as_str() {
        "image/png" => "image/png",
        "image/jpeg" | "image/jpg" => "image/jpeg",
        "image/webp" => "image/webp",
        "image/gif" => "image/gif",
        _ => {
            return Err(json_error(
                StatusCode::BAD_REQUEST,
                "Logo must be PNG, JPEG, WEBP, or GIF.",
            ));
        }
    };
    let bytes = STANDARD
        .decode(payload.trim())
        .map_err(|_| json_error(StatusCode::BAD_REQUEST, "Logo data is not valid base64."))?;
    if bytes.is_empty() {
        return Err(json_error(StatusCode::BAD_REQUEST, "Logo file is empty."));
    }
    if bytes.len() > MAX_LOGO_BYTES {
        return Err(json_error(
            StatusCode::BAD_REQUEST,
            "Logo file must be 2 MB or smaller.",
        ));
    }
    Ok((normalized_mime.to_string(), bytes))
}

async fn fetch_campus(pool: &MySqlPool, id: &str) -> Result<Option<CampusDto>, sqlx::Error> {
    let row: Option<(
        String,
        String,
        Option<String>,
        i32,
        i64,
        Option<String>,
        Option<String>,
        i64,
    )> = sqlx::query_as(
        "SELECT c.id, c.name, c.code, c.max_instructors, (SELECT COUNT(*) FROM users u WHERE u.campus_id = c.id AND u.role_id = 'instructor'), c.address, c.phone, (c.logo_data IS NOT NULL) FROM campuses c WHERE c.id = ?",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?;

    Ok(row.map(
        |(id, name, code, max_instructors, count, address, phone, has_logo)| CampusDto {
            id,
            name,
            code,
            max_instructors,
            instructor_count: count as i32,
            address,
            phone,
            has_logo: has_logo != 0,
        },
    ))
}

pub async fn get_my_campus(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<CampusDto>, (StatusCode, Json<ApiError>)> {
    let auth = require_auth(&state, &headers).await?;
    if auth.role != "instructor" {
        return Err(json_error(
            StatusCode::FORBIDDEN,
            "Only instructors have a campus profile.",
        ));
    }

    let Some(user_id) = auth.user_id.as_deref() else {
        return Err(json_error(
            StatusCode::UNAUTHORIZED,
            "Session expired or invalid.",
        ));
    };

    let row: Option<(Option<String>,)> = sqlx::query_as(
        "SELECT campus_id FROM users WHERE id = ? AND role_id = 'instructor'",
    )
    .bind(user_id)
    .fetch_optional(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let Some((Some(campus_id),)) = row else {
        return Err(json_error(
            StatusCode::NOT_FOUND,
            "This instructor is not assigned to a campus yet.",
        ));
    };

    let campus = fetch_campus(&state.pool, &campus_id)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    Ok(Json(campus))
}

pub async fn list_campuses(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CampusDto>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let rows: Vec<(
        String,
        String,
        Option<String>,
        i32,
        i64,
        Option<String>,
        Option<String>,
        i64,
    )> = sqlx::query_as(
        "SELECT c.id, c.name, c.code, c.max_instructors, (SELECT COUNT(*) FROM users u WHERE u.campus_id = c.id AND u.role_id = 'instructor'), c.address, c.phone, (c.logo_data IS NOT NULL) FROM campuses c ORDER BY c.name ASC",
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let items = rows
        .into_iter()
        .map(
            |(id, name, code, max_instructors, count, address, phone, has_logo)| CampusDto {
                id,
                name,
                code,
                max_instructors,
                instructor_count: count as i32,
                address,
                phone,
                has_logo: has_logo != 0,
            },
        )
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
    let code = validate_campus_code(&payload.code)?;
    validate_max_instructors(payload.max_instructors)?;
    let address = normalize_address(payload.address)?;
    let phone = normalize_phone(payload.phone)?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE name = ?")
        .bind(&name)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "A campus with that name already exists.",
        ));
    }

    let duplicate_code: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE code = ?")
        .bind(&code)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if duplicate_code.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "That campus code is already used.",
        ));
    }

    let existing_ids: Vec<(String,)> =
        sqlx::query_as("SELECT id FROM campuses ORDER BY id FOR UPDATE")
            .fetch_all(&mut *tx)
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    let max_number = existing_ids
        .iter()
        .filter_map(|(id,)| {
            id.strip_prefix("cmp-")
                .and_then(|suffix| suffix.parse::<u32>().ok())
        })
        .max()
        .unwrap_or(0);
    let id = format!("cmp-{:02}", max_number + 1);

    sqlx::query(
        "INSERT INTO campuses (id, name, code, max_instructors, address, phone) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&name)
    .bind(&code)
    .bind(payload.max_instructors)
    .bind(&address)
    .bind(&phone)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok((
        StatusCode::CREATED,
        Json(CampusDto {
            id,
            name,
            code: Some(code),
            max_instructors: payload.max_instructors,
            instructor_count: 0,
            address,
            phone,
            has_logo: false,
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

    let existing: Option<(String, Option<String>, i32, Option<String>, Option<String>)> =
        sqlx::query_as(
            "SELECT name, code, max_instructors, address, phone FROM campuses WHERE id = ? FOR UPDATE",
        )
        .bind(&id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (current_name, current_code, current_max, current_address, current_phone) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    let next_name = match payload.name.as_deref() {
        Some(value) => validate_campus_name(value)?,
        None => current_name,
    };
    let next_code = match payload.code.as_deref() {
        Some(value) => Some(validate_campus_code(value)?),
        None => current_code,
    };
    let next_max = payload.max_instructors.unwrap_or(current_max);
    validate_max_instructors(next_max)?;
    let next_address = match payload.address {
        Some(value) => normalize_address(Some(value))?,
        None => current_address,
    };
    let next_phone = match payload.phone {
        Some(value) => normalize_phone(Some(value))?,
        None => current_phone,
    };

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

    if let Some(ref next_code_value) = next_code {
        let duplicate_code: Option<(String,)> =
            sqlx::query_as("SELECT id FROM campuses WHERE code = ? AND id <> ?")
                .bind(next_code_value)
                .bind(&id)
                .fetch_optional(&mut *tx)
                .await
                .map_err(|err| {
                    json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}"))
                })?;
        if duplicate_code.is_some() {
            return Err(json_error(
                StatusCode::CONFLICT,
                "That campus code is already used.",
            ));
        }
    }

    sqlx::query(
        "UPDATE campuses SET name = ?, code = ?, max_instructors = ?, address = ?, phone = ? WHERE id = ?",
    )
    .bind(&next_name)
    .bind(&next_code)
    .bind(next_max)
    .bind(&next_address)
    .bind(&next_phone)
    .bind(&id)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus = fetch_campus(&state.pool, &id)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;

    Ok(Json(campus))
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
            "Cannot delete a campus that still has instructors. Delete its instructor accounts first.",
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

pub async fn upload_campus_logo(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UploadLogoRequest>,
) -> Result<Json<CampusDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let (mime, bytes) = parse_logo_data_url(&payload.logo_data_url)?;

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE id = ?")
        .bind(&id)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_none() {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus not found."));
    }

    sqlx::query("UPDATE campuses SET logo_data = ?, logo_mime = ? WHERE id = ?")
        .bind(&bytes)
        .bind(&mime)
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus = fetch_campus(&state.pool, &id)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;
    Ok(Json(campus))
}

pub async fn delete_campus_logo(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<CampusDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM campuses WHERE id = ?")
        .bind(&id)
        .fetch_optional(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_none() {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus not found."));
    }

    sqlx::query("UPDATE campuses SET logo_data = NULL, logo_mime = NULL WHERE id = ?")
        .bind(&id)
        .execute(&state.pool)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let campus = fetch_campus(&state.pool, &id)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Campus not found."))?;
    Ok(Json(campus))
}

pub async fn get_campus_logo(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Response, (StatusCode, Json<ApiError>)> {
    let row: Option<(Option<Vec<u8>>, Option<String>)> =
        sqlx::query_as("SELECT logo_data, logo_mime FROM campuses WHERE id = ?")
            .bind(&id)
            .fetch_optional(&state.pool)
            .await
            .map_err(|err| {
                json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}"))
            })?;

    let Some((Some(data), Some(mime))) = row else {
        return Err(json_error(StatusCode::NOT_FOUND, "Campus logo not found."));
    };

    let mut headers = HeaderMap::new();
    let content_type = HeaderValue::from_str(&mime)
        .unwrap_or_else(|_| HeaderValue::from_static("application/octet-stream"));
    headers.insert(header::CONTENT_TYPE, content_type);
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    Ok((headers, data).into_response())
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

pub async fn update_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, user_id)): Path<(String, String)>,
    Json(payload): Json<UpdateInstructorRequest>,
) -> Result<Json<InstructorDto>, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let existing: Option<(String, String, bool, DateTime<Utc>)> = sqlx::query_as(
        "SELECT username, display_name, active, created_at FROM users WHERE id = ? AND campus_id = ? AND role_id = 'instructor' FOR UPDATE",
    )
    .bind(&user_id)
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let (current_username, current_display_name, active, created_at) = existing
        .ok_or_else(|| json_error(StatusCode::NOT_FOUND, "Instructor not found in this campus."))?;

    let next_username = match payload.username.as_deref() {
        Some(value) => validate_username(value)?,
        None => current_username,
    };

    let next_display_name = match payload.display_name.as_deref() {
        Some(value) => {
            let trimmed = value.trim();
            if trimmed.is_empty() {
                next_username.clone()
            } else if trimmed.chars().count() > 120 {
                return Err(json_error(
                    StatusCode::BAD_REQUEST,
                    "Display name must be 120 characters or fewer.",
                ));
            } else {
                trimmed.to_string()
            }
        }
        None => current_display_name,
    };

    let next_password_hash = match payload.password.as_deref() {
        Some(value) if !value.is_empty() => {
            validate_password(value)?;
            Some(
                hash_password(value)
                    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, err))?,
            )
        }
        _ => None,
    };

    let duplicate: Option<(String,)> =
        sqlx::query_as("SELECT id FROM users WHERE username = ? AND id <> ?")
            .bind(&next_username)
            .bind(&user_id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if duplicate.is_some() {
        return Err(json_error(
            StatusCode::CONFLICT,
            "That username is already taken.",
        ));
    }

    sqlx::query(
        "UPDATE users SET username = ?, display_name = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?",
    )
    .bind(&next_username)
    .bind(&next_display_name)
    .bind(&next_password_hash)
    .bind(&user_id)
    .execute(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    sqlx::query("UPDATE auth_sessions SET display_name = ?, identifier = ? WHERE user_id = ?")
        .bind(&next_display_name)
        .bind(&next_username)
        .bind(&user_id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(Json(InstructorDto {
        id: user_id,
        username: next_username,
        display_name: next_display_name,
        active,
        created_at: created_at.to_rfc3339(),
    }))
}

pub async fn delete_instructor(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path((id, user_id)): Path<(String, String)>,
) -> Result<StatusCode, (StatusCode, Json<ApiError>)> {
    require_admin(&state, &headers).await?;

    let mut tx = state
        .pool
        .begin()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    let existing: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM users WHERE id = ? AND campus_id = ? AND role_id = 'instructor' FOR UPDATE",
    )
    .bind(&user_id)
    .bind(&id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;
    if existing.is_none() {
        return Err(json_error(
            StatusCode::NOT_FOUND,
            "Instructor not found in this campus.",
        ));
    }

    sqlx::query("UPDATE tokens SET created_by = NULL WHERE created_by = ?")
        .bind(&user_id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    sqlx::query("DELETE FROM auth_sessions WHERE user_id = ?")
        .bind(&user_id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    sqlx::query("DELETE FROM users WHERE id = ?")
        .bind(&user_id)
        .execute(&mut *tx)
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    tx.commit()
        .await
        .map_err(|err| json_error(StatusCode::INTERNAL_SERVER_ERROR, format!("Database error: {err}")))?;

    Ok(StatusCode::NO_CONTENT)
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
            "This instructor is already assigned to another campus. Delete the account from its current campus first.",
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
