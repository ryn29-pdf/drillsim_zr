ALTER TABLE campuses
    ADD COLUMN code VARCHAR(3) NULL UNIQUE AFTER name,
    MODIFY COLUMN max_instructors INT NOT NULL DEFAULT 10;

DROP TABLE tokens;

CREATE TABLE tokens (
    code VARCHAR(64) PRIMARY KEY,
    campus_id VARCHAR(36) NOT NULL,
    student_now VARCHAR(120) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    allowed_ip VARCHAR(45) NOT NULL,
    created_by VARCHAR(36) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tokens_campus FOREIGN KEY (campus_id) REFERENCES campuses(id),
    INDEX idx_tokens_campus_id (campus_id),
    INDEX idx_tokens_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE auth_sessions
    MODIFY COLUMN student_token_id VARCHAR(64) NULL;
