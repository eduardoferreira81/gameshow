CREATE TABLE IF NOT EXISTS gs_article_revision (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  state ENUM('draft','review','approved','published','archived') NOT NULL,
  event ENUM('created','edited','submitted','returned','approved','published','archived','reopened','restored') NOT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  summary VARCHAR(600) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id,slug,revision),
  FOREIGN KEY (site_id,slug) REFERENCES gs_article (site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
