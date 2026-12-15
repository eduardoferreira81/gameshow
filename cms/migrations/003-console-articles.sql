CREATE TABLE IF NOT EXISTS gs_console_article (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  article_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  PRIMARY KEY (site_id, console_slug, article_slug),
  KEY article_catalog (site_id, article_slug, console_slug),
  CONSTRAINT gs_console_article_parent FOREIGN KEY (site_id, article_slug)
    REFERENCES gs_article (site_id, slug) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
