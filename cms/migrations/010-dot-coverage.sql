CREATE TABLE IF NOT EXISTS gs_dot_coverage_run (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  run_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  started_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  finished_at DATETIME(6) NULL,
  state ENUM('running','complete','incomplete') NOT NULL DEFAULT 'running',
  snapshot JSON NOT NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (site_id,run_id),
  KEY coverage_recent (site_id,started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
