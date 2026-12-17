CREATE TABLE IF NOT EXISTS gs_console_revision (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  model_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  label VARCHAR(160) NOT NULL,
  revision_type ENUM('board','case','component','controller','edition','other') NOT NULL,
  notes TEXT NOT NULL,
  PRIMARY KEY (site_id,console_slug,model_slug,slug),
  FOREIGN KEY (site_id,console_slug,model_slug) REFERENCES gs_console_model (site_id,console_slug,slug),
  FOREIGN KEY (site_id,source_slug) REFERENCES gs_console_source (site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_sales (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  region_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  market_label VARCHAR(180) NOT NULL,
  units BIGINT UNSIGNED NOT NULL,
  metric ENUM('sell-through','shipments','manufacturer-sales','unspecified') NOT NULL,
  product_kind ENUM('hardware','software') NOT NULL,
  qualifier ENUM('exact','approximate','more-than','at-least') NOT NULL,
  scope ENUM('cumulative','fiscal-period','other') NOT NULL,
  market_reference_on DATE NULL,
  cutoff_precision ENUM('day','month','year','unknown') NOT NULL DEFAULT 'unknown',
  source_locator VARCHAR(180) NULL,
  notes VARCHAR(500) NULL,
  PRIMARY KEY (site_id,console_slug,slug),
  FOREIGN KEY (site_id,console_slug) REFERENCES gs_console (site_id,slug),
  FOREIGN KEY (site_id,source_slug) REFERENCES gs_console_source (site_id,slug),
  FOREIGN KEY (site_id,region_slug) REFERENCES gs_console_region (site_id,slug),
  CHECK (units>0),
  CHECK ((market_reference_on IS NULL) = (cutoff_precision = 'unknown')),
  CHECK (cutoff_precision<>'year' OR (MONTH(market_reference_on)=1 AND DAY(market_reference_on)=1)),
  CHECK (cutoff_precision<>'month' OR DAY(market_reference_on)=1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_accessory (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(160) NOT NULL,
  accessory_type ENUM('controller','memory','adapter','expansion','other') NOT NULL,
  manufacturer VARCHAR(160) NULL,
  official BOOLEAN NULL,
  model_scope VARCHAR(200) NULL,
  notes TEXT NOT NULL,
  PRIMARY KEY (site_id,console_slug,slug),
  FOREIGN KEY (site_id,console_slug) REFERENCES gs_console (site_id,slug),
  FOREIGN KEY (site_id,source_slug) REFERENCES gs_console_source (site_id,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_game (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title VARCHAR(200) NOT NULL,
  developer VARCHAR(180) NULL,
  publisher VARCHAR(180) NULL,
  genre VARCHAR(120) NULL,
  summary TEXT NOT NULL,
  cover_path VARCHAR(512) NULL,
  cover_credit VARCHAR(240) NULL,
  cover_license VARCHAR(160) NULL,
  cover_source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  cover_verified_at DATETIME(6) NULL,
  state ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  PRIMARY KEY (site_id,slug),
  FOREIGN KEY (site_id,cover_source_slug) REFERENCES gs_console_source (site_id,slug),
  CHECK (cover_verified_at IS NULL OR (cover_path IS NOT NULL AND cover_source_slug IS NOT NULL AND cover_credit IS NOT NULL AND cover_license IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_game_platform (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  game_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  edition_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  region_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  release_year SMALLINT UNSIGNED NULL,
  selection_reason VARCHAR(500) NULL,
  featured_position SMALLINT UNSIGNED NULL,
  PRIMARY KEY (site_id,game_slug,console_slug,edition_slug),
  KEY console_featured (site_id,console_slug,featured_position,game_slug),
  FOREIGN KEY (site_id,console_slug) REFERENCES gs_console (site_id,slug),
  FOREIGN KEY (site_id,game_slug) REFERENCES gs_game (site_id,slug),
  FOREIGN KEY (site_id,region_slug) REFERENCES gs_console_region (site_id,slug),
  FOREIGN KEY (site_id,source_slug) REFERENCES gs_console_source (site_id,slug),
  CHECK (release_year IS NULL OR release_year BETWEEN 1950 AND 2200),
  CHECK (featured_position IS NULL OR (featured_position > 0 AND selection_reason IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
