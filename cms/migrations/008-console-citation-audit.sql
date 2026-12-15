CREATE TABLE IF NOT EXISTS gs_console_citation_audit (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  revision INT UNSIGNED NOT NULL,
  action ENUM('added','replaced','unlinked') NOT NULL,
  before_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  before_locator VARCHAR(180) NULL,
  after_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  after_locator VARCHAR(180) NULL,
  PRIMARY KEY (site_id,console_slug,revision),
  FOREIGN KEY (site_id,console_slug,revision) REFERENCES gs_console_editorial_event (site_id,console_slug,revision),
  FOREIGN KEY (site_id,before_slug) REFERENCES gs_console_source (site_id,slug),
  FOREIGN KEY (site_id,after_slug) REFERENCES gs_console_source (site_id,slug),
  CHECK ((action='added' AND before_slug IS NULL AND after_slug IS NOT NULL)
      OR (action='replaced' AND before_slug IS NOT NULL AND after_slug IS NOT NULL)
      OR (action='unlinked' AND before_slug IS NOT NULL AND after_slug IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
