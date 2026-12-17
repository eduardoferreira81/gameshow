CREATE TABLE IF NOT EXISTS gs_newsroom_article (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  author_id BIGINT UNSIGNED NULL,
  actor_kind ENUM('human','agent') NOT NULL,
  content_type ENUM('news','review','analysis','guide','release','hardware','retro') NOT NULL,
  fact_state ENUM('rumor','confirmed','official','leak','denied','updated','investigating') NOT NULL,
  metadata JSON NOT NULL,
  review JSON NULL,
  approved_revision INT UNSIGNED NULL,
  scheduled_at DATETIME(6) NULL,
  PRIMARY KEY (site_id,slug),
  KEY scheduled_queue (site_id,scheduled_at),
  FOREIGN KEY (site_id,slug) REFERENCES gs_article(site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_revision (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  snapshot JSON NOT NULL,
  PRIMARY KEY (site_id,slug,revision),
  FOREIGN KEY (site_id,slug) REFERENCES gs_article(site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor VARCHAR(120) NOT NULL,
  action VARCHAR(80) NOT NULL,
  target VARCHAR(160) NOT NULL,
  detail JSON NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY audit_site (site_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_record (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  kind ENUM('source','media','event','release','console','game','profile','settings','curation') NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  payload JSON NOT NULL,
  state ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (site_id,kind,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_task (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  task_key VARCHAR(160) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  kind ENUM('scan','draft','monitor','publish') NOT NULL,
  payload JSON NOT NULL,
  state ENUM('pending','running','done','failed') NOT NULL DEFAULT 'pending',
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  available_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  lease_until DATETIME(6) NULL,
  lease_token CHAR(64) CHARACTER SET ascii NULL,
  last_error VARCHAR(120) NULL,
  UNIQUE KEY task_identity (site_id,task_key),
  KEY task_ready (site_id,state,available_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_discovery (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  payload JSON NOT NULL,
  state ENUM('new','queued','ignored') NOT NULL DEFAULT 'new',
  discovered_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id,fingerprint)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gs_newsroom_budget (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  period_key VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  reserved_microusd BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (site_id,period_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS gs_newsroom_proposal (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  base_revision INT UNSIGNED NOT NULL,
  payload JSON NOT NULL,
  reason VARCHAR(1000) NOT NULL,
  actor VARCHAR(120) NOT NULL,
  state ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY pending_proposals (site_id,state,id),
  FOREIGN KEY (site_id,slug) REFERENCES gs_article(site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS gs_newsroom_login_limit (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  minute_bucket BIGINT UNSIGNED NOT NULL,
  attempts INT UNSIGNED NOT NULL,
  PRIMARY KEY (site_id,minute_bucket)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
