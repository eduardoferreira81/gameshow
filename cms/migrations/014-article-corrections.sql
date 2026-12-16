CREATE TABLE IF NOT EXISTS gs_article_correction (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  public_revision INT UNSIGNED NOT NULL,
  PRIMARY KEY (site_id,slug),
  FOREIGN KEY (site_id,slug,public_revision) REFERENCES gs_article_revision (site_id,slug,revision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
