CREATE TABLE IF NOT EXISTS gs_console_editorial_event (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  event ENUM('created','edited','submitted','returned','published','archived') NOT NULL,
  account_id BIGINT UNSIGNED NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id,console_slug,revision),
  FOREIGN KEY (site_id,console_slug) REFERENCES gs_console (site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
