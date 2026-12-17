CREATE TABLE IF NOT EXISTS gs_media_quota (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  used_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  asset_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (site_id),
  CHECK (used_bytes <= 33554432),
  CHECK (asset_count <= 120)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_media_asset (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  asset_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  state ENUM('private','approved','retired') NOT NULL DEFAULT 'private',
  alt_text VARCHAR(250) NOT NULL,
  caption VARCHAR(600) NOT NULL,
  credit VARCHAR(250) NOT NULL,
  license_code VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_url VARCHAR(1500) NOT NULL,
  focal_x SMALLINT UNSIGNED NOT NULL,
  focal_y SMALLINT UNSIGNED NOT NULL,
  width SMALLINT UNSIGNED NOT NULL,
  height SMALLINT UNSIGNED NOT NULL,
  thumb_width SMALLINT UNSIGNED NOT NULL,
  thumb_height SMALLINT UNSIGNED NOT NULL,
  sha256 BINARY(32) NOT NULL,
  byte_size INT UNSIGNED NOT NULL,
  image_full MEDIUMBLOB NOT NULL,
  image_thumb MEDIUMBLOB NOT NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (site_id, asset_id),
  KEY media_site_state (site_id, state, asset_id),
  FOREIGN KEY (site_id) REFERENCES gs_media_quota (site_id),
  FOREIGN KEY (uploaded_by) REFERENCES gs_admin_account (id),
  CHECK (focal_x <= 100 AND focal_y <= 100),
  CHECK (width BETWEEN 1 AND 1600 AND height BETWEEN 1 AND 1600),
  CHECK (thumb_width BETWEEN 1 AND 480 AND thumb_height BETWEEN 1 AND 480),
  CHECK (byte_size = OCTET_LENGTH(image_full) + OCTET_LENGTH(image_thumb)),
  CHECK (byte_size BETWEEN 1 AND 2621440)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_media_event (
  event_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  asset_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  event ENUM('uploaded','approved','retired','deleted') NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (event_id),
  KEY media_event_asset (site_id, asset_id, event_id),
  FOREIGN KEY (actor_id) REFERENCES gs_admin_account (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_article_revision_image (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  asset_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (site_id, slug, revision),
  KEY article_image_asset (site_id, asset_id),
  FOREIGN KEY (site_id, slug, revision) REFERENCES gs_article_revision (site_id, slug, revision),
  FOREIGN KEY (site_id, asset_id) REFERENCES gs_media_asset (site_id, asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
