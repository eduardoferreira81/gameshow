CREATE TABLE IF NOT EXISTS gs_article_schedule (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  article_revision INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL,
  publisher_id BIGINT UNSIGNED NOT NULL,
  publish_at DATETIME(6) NOT NULL,
  status ENUM('pending','cancelled','published','blocked') NOT NULL,
  PRIMARY KEY (site_id,slug),
  KEY due_jobs (site_id,status,publish_at,slug),
  FOREIGN KEY (site_id,slug,article_revision) REFERENCES gs_article_revision (site_id,slug,revision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS gs_article_schedule_event (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  version INT UNSIGNED NOT NULL,
  article_revision INT UNSIGNED NOT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  event ENUM('scheduled','rescheduled','cancelled','published','article_changed','publisher_ineligible','media_unavailable') NOT NULL,
  publish_at DATETIME(6) NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id,slug,version),
  FOREIGN KEY (site_id,slug,article_revision) REFERENCES gs_article_revision (site_id,slug,revision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
