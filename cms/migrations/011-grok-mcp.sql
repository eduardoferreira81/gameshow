CREATE TABLE IF NOT EXISTS gs_grok_mcp (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  autonomous_publish TINYINT(1) UNSIGNED NOT NULL DEFAULT 0,
  publication_changed_by VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  publication_changed_at DATETIME(6) NULL,
  token_changed_by VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  token_changed_at DATETIME(6) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT grok_publish_boolean CHECK (autonomous_publish IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
