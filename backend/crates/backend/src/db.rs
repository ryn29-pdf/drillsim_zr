use argon2::{
    password_hash::{PasswordHasher, SaltString},
    Argon2,
};
use serde_json::json;
use shared_types::SimConfig;
use sqlx::{mysql::MySqlPoolOptions, MySqlPool};
use tracing::info;
use uuid::Uuid;

pub async fn connect_and_migrate(database_url: &str) -> Result<MySqlPool, sqlx::Error> {
    let pool = MySqlPoolOptions::new()
        .max_connections(10)
        .connect(database_url)
        .await?;

    sqlx::migrate!("./migrations").run(&pool).await?;
    seed_defaults(&pool).await?;
    Ok(pool)
}

pub fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::encode_b64(Uuid::new_v4().as_bytes())
        .map_err(|err| format!("salt error: {err}"))?;
    let hash = Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map_err(|err| format!("argon2 hash error: {err}"))?;
    Ok(hash.to_string())
}

async fn seed_defaults(pool: &MySqlPool) -> Result<(), sqlx::Error> {
    let user_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
        .fetch_one(pool)
        .await?;

    if user_count.0 == 0 {
        let admin_hash = hash_password("admin123").expect("hash admin password");
        let instructor_hash = hash_password("drillsim123").expect("hash instructor password");

        sqlx::query(
            "INSERT INTO users (id, username, display_name, password_hash, role_id, active) VALUES (?, ?, ?, ?, ?, TRUE), (?, ?, ?, ?, ?, TRUE)",
        )
        .bind("usr-admin")
        .bind("admin")
        .bind("Lead Instructor")
        .bind(admin_hash)
        .bind("admin")
        .bind("usr-instructor")
        .bind("instructor")
        .bind("Drilling Instructor")
        .bind(instructor_hash)
        .bind("instructor")
        .execute(pool)
        .await?;

        info!("seeded default accounts (admin / instructor)");
    }

    let token_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM tokens")
        .fetch_one(pool)
        .await?;

    if token_count.0 == 0 {
        let defaults = [
            ("tok-1", "RIG-A1", "DSZR-2026-A104", 18, 25, true),
            ("tok-2", "RIG-B2", "DSZR-2026-B208", 12, 20, true),
            ("tok-3", "KICK-04", "DSZR-2026-K412", 9, 15, true),
            ("tok-4", "BOP-09", "DSZR-2026-P901", 0, 20, false),
        ];
        for (id, group_label, code, used_count, max_students, active) in defaults {
            sqlx::query(
                "INSERT INTO tokens (id, group_label, code, used_count, max_students, active, allowed_ip) VALUES (?, ?, ?, ?, ?, ?, '127.0.0.1')",
            )
            .bind(id)
            .bind(group_label)
            .bind(code)
            .bind(used_count)
            .bind(max_students)
            .bind(active)
            .execute(pool)
            .await?;
        }
        info!("seeded default access tokens");
    }

    let scenario_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM scenarios")
        .fetch_one(pool)
        .await?;

    if scenario_count.0 == 0 {
        let scenarios = [
            ("sc-1", "Kick Detection Drill", "8,400 ft", "10.2 ppg", "Standard", true),
            ("sc-2", "BOP Shut-In Procedure", "10,150 ft", "11.4 ppg", "Intermediate", true),
            ("sc-3", "Wait & Weight Method", "12,300 ft", "12.8 ppg", "Advanced", true),
            ("sc-4", "Driller's Method Lab", "9,600 ft", "10.8 ppg", "Standard", false),
        ];
        for (id, name, depth_ft, mud_weight_ppg, difficulty, enabled) in scenarios {
            sqlx::query(
                "INSERT INTO scenarios (id, name, depth_ft, mud_weight_ppg, difficulty, enabled) VALUES (?, ?, ?, ?, ?, ?)",
            )
            .bind(id)
            .bind(name)
            .bind(depth_ft)
            .bind(mud_weight_ppg)
            .bind(difficulty)
            .bind(enabled)
            .execute(pool)
            .await?;
        }
        info!("seeded default scenarios");
    }

    let config_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM exercise_configs")
        .fetch_one(pool)
        .await?;

    if config_count.0 == 0 {
        let sim_def = SimConfig::default();
        let default_json = json!({
            "rigType": "",
            "kelly": "-",
            "drillingBop": "Fitted",
            "drillStringCompensator": "Not Available",
            "cementingEquipment": "Not Fitted",
            "chokeKillLineId": "3.00",
            "chokeKillLineUnit": "in",
            "chokeLineFrictionFactor": "1.00",
            "killLineFrictionFactor": "",
            "flowNippleId": "13.62",
            "flowNippleUnit": "in",
            "airGapFt": "30.00",
            "flowlineToGroundFt": "25.00",
            "rigClass": "PDSI #08.1 / H40D-M",
            "bopRatingPsi": "10,000 psi",
            "derrickCapacityKlbs": "750 klbs",
            "tvdFt": sim_def.tvd_ft.to_string(),
            "mdFt": sim_def.md_ft.to_string(),
            "casingShoeFt": "7800",
            "openHoleIn": "8.5",
            "drillPipeOdIn": "5.0",
            "hwdpLengthFt": "900",
            "drillCollarOdIn": "6.5",
            "bhaLengthFt": "620",
            "porePressurePpg": sim_def.pore_pressure_ppg.to_string(),
            "fractureGradientPpg": sim_def.fracture_gradient_ppg.to_string(),
            "influxType": "Gas Kick",
            "kickIntensityPsi": sim_def.kick_intensity_psi.to_string(),
            "mudWeightPpg": sim_def.mud_weight_ppg.to_string(),
            "plasticViscosityCp": "18",
            "yieldPoint": "14",
            "activePitBbl": sim_def.active_pit_bbl.to_string(),
            "pump1OutputBbl": sim_def.pump1_output_bbl.to_string(),
            "pump2OutputBbl": sim_def.pump2_output_bbl.to_string(),
            "chokeLineFrictionPsi": sim_def.choke_line_friction_psi.to_string(),
            "accumulatorPsi": sim_def.accumulator_initial_psi.to_string()
        });

        sqlx::query("INSERT INTO exercise_configs (id, name, config_json) VALUES (?, ?, ?)")
            .bind("cfg-default")
            .bind("Default Exercise Config")
            .bind(default_json.to_string())
            .execute(pool)
            .await?;
        info!("seeded default exercise_configs");
    }

    let session_count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM sim_sessions")
        .fetch_one(pool)
        .await?;

    if session_count.0 == 0 {
        let history = [
            ("act-1", "SIM_000142", "Kick Detection Drill", Some("DSZR-2026-A104"), "Trainee #014", 94, "Completed"),
            ("act-2", "SIM_000141", "BOP Shut-In Procedure", Some("DSZR-2026-A104"), "Trainee #008", 91, "Completed"),
            ("act-3", "SIM_000140", "Wait & Weight Method", Some("DSZR-2026-B208"), "Trainee #021", 76, "In Progress"),
            ("act-4", "SIM_000139", "Choke Manifold Control", Some("DSZR-2026-K412"), "Trainee #019", 62, "Needs Review"),
            ("act-5", "SIM_000138", "Driller's Method Lab", Some("DSZR-2026-A104"), "Trainee #005", 96, "Completed"),
            ("act-6", "SIM_000137", "Pit Gain Monitoring", Some("DSZR-2026-B208"), "Trainee #011", 88, "Completed"),
        ];
        for (id, session_code, scenario_name, token_code, trainee_label, score_pct, status) in history {
            sqlx::query(
                "INSERT INTO sim_sessions (id, session_code, scenario_name, student_token_code, trainee_label, score_pct, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
            )
            .bind(id)
            .bind(session_code)
            .bind(scenario_name)
            .bind(token_code)
            .bind(trainee_label)
            .bind(score_pct)
            .bind(status)
            .execute(pool)
            .await?;
        }
        info!("seeded default sim_sessions history");
    }

    Ok(())
}
