CREATE TABLE IF NOT EXISTS gs_article_submission (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  submitted_by_account_id BIGINT UNSIGNED NOT NULL,
  submitted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id, slug, revision),
  KEY submission_account (submitted_by_account_id),
  CONSTRAINT gs_article_submission_article FOREIGN KEY (site_id, slug)
    REFERENCES gs_article (site_id, slug) ON DELETE CASCADE,
  CONSTRAINT gs_article_submission_account FOREIGN KEY (submitted_by_account_id)
    REFERENCES gs_admin_account (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS gs_article_transition_event (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  from_state ENUM('draft','review','approved','published','archived') NOT NULL,
  to_state ENUM('draft','review','approved','published','archived') NOT NULL,
  actor_account_id BIGINT UNSIGNED NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id, slug, revision),
  KEY transition_actor (actor_account_id),
  CONSTRAINT gs_article_transition_article FOREIGN KEY (site_id, slug)
    REFERENCES gs_article (site_id, slug) ON DELETE CASCADE,
  CONSTRAINT gs_article_transition_actor FOREIGN KEY (actor_account_id)
    REFERENCES gs_admin_account (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
