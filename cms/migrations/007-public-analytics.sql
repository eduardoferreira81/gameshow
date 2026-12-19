CREATE TABLE IF NOT EXISTS gs_public_analytics (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  event_type ENUM('view','share','engagement') NOT NULL,
  page_path VARCHAR(240) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  locale ENUM('pt-BR','en','es') NOT NULL,
  session_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  referrer_host VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  device ENUM('desktop','mobile','tablet','other') NOT NULL,
  browser VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  detail VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
  seconds_spent SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  KEY analytics_period (site_id,occurred_at,event_type),
  KEY analytics_page (site_id,page_path,occurred_at),
  KEY analytics_session (site_id,session_hash,occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
