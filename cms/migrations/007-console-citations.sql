CREATE TABLE IF NOT EXISTS gs_console_citation (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_locator VARCHAR(180) NULL,
  PRIMARY KEY (site_id,console_slug,source_slug),
  FOREIGN KEY (site_id,console_slug) REFERENCES gs_console (site_id,slug),
  FOREIGN KEY (site_id,source_slug) REFERENCES gs_console_source (site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
