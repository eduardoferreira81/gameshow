CREATE TABLE IF NOT EXISTS gs_media_storage (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  object_key VARCHAR(150) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  content LONGBLOB NOT NULL,
  expires_at DATETIME(6) NULL,
  PRIMARY KEY (site_id,object_key),
  KEY media_expiry (expires_at)
) ENGINE=InnoDB;
