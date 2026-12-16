CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(32) PRIMARY KEY,
    label VARCHAR(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (id, label) VALUES
    ('admin', 'Admin'),
    ('instructor', 'Instructor'),
    ('student', 'Student');

CREATE TABLE users_new (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    display_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id VARCHAR(32) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by VARCHAR(36) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users_new (id, username, display_name, password_hash, role_id, active, created_by, created_at)
SELECT
    id,
    username,
    display_name,
    password_hash,
    CASE
        WHEN username = 'admin' THEN 'admin'
        WHEN role IN ('admin', 'instructor', 'student') THEN role
        ELSE 'instructor'
    END,
    TRUE,
    NULL,
    created_at
FROM users;

DROP TABLE users;
RENAME TABLE users_new TO users;

RENAME TABLE student_tokens TO tokens;
ALTER TABLE tokens
    ADD COLUMN allowed_ip VARCHAR(45) NOT NULL DEFAULT '127.0.0.1' AFTER active,
    ADD COLUMN created_by VARCHAR(36) NULL AFTER allowed_ip;
