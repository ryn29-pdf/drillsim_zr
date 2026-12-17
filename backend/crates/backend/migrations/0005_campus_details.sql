ALTER TABLE users DROP FOREIGN KEY fk_users_campus;

CREATE TABLE campus_id_map (
    old_id VARCHAR(36) PRIMARY KEY,
    new_id VARCHAR(36) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO campus_id_map (old_id, new_id)
SELECT id, CONCAT('cmp-', LPAD(ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC), 2, '0'))
FROM campuses;

UPDATE campuses c
JOIN campus_id_map m ON c.id = m.old_id
SET c.id = m.new_id;

UPDATE users u
JOIN campus_id_map m ON u.campus_id = m.old_id
SET u.campus_id = m.new_id;

DROP TABLE campus_id_map;

ALTER TABLE users
    ADD CONSTRAINT fk_users_campus FOREIGN KEY (campus_id) REFERENCES campuses(id);

ALTER TABLE campuses
    ADD COLUMN address VARCHAR(255) NULL AFTER max_instructors,
    ADD COLUMN phone VARCHAR(32) NULL AFTER address,
    ADD COLUMN logo_data LONGBLOB NULL AFTER phone,
    ADD COLUMN logo_mime VARCHAR(64) NULL AFTER logo_data;
