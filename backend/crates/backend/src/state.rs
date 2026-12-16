use std::sync::Arc;

use sqlx::MySqlPool;

use crate::session::SessionManager;

#[derive(Clone)]
pub struct AppState {
    pub pool: MySqlPool,
    pub sessions: Arc<SessionManager>,
}
