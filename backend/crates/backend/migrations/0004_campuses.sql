CREATE TABLE campuses (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    max_instructors INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE users
    ADD COLUMN campus_id VARCHAR(36) NULL AFTER created_by,
    ADD INDEX idx_users_campus_id (campus_id),
    ADD CONSTRAINT fk_users_campus FOREIGN KEY (campus_id) REFERENCES campuses(id);

CREATE INDEX idx_tokens_created_by ON tokens (created_by);
