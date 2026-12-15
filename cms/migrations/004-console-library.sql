CREATE TABLE IF NOT EXISTS gs_console_manufacturer (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(180) NOT NULL,
  PRIMARY KEY (site_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_generation (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  ordinal SMALLINT UNSIGNED NULL,
  label VARCHAR(120) NOT NULL,
  PRIMARY KEY (site_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_region (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  label VARCHAR(120) NOT NULL,
  PRIMARY KEY (site_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_source (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title VARCHAR(240) NOT NULL,
  publisher VARCHAR(180) NOT NULL,
  url VARCHAR(2048) NOT NULL,
  consulted_on DATE NOT NULL,
  published_on DATE NULL,
  kind ENUM('manufacturer','archive','specialist','community') NOT NULL,
  PRIMARY KEY (site_id, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  manufacturer_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  generation_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  name VARCHAR(180) NOT NULL,
  kind ENUM('home','handheld','hybrid','microconsole','special') NOT NULL,
  first_release_year SMALLINT UNSIGNED NULL,
  summary TEXT NOT NULL,
  history MEDIUMTEXT NULL,
  state ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  PRIMARY KEY (site_id, slug),
  FOREIGN KEY (site_id, manufacturer_slug) REFERENCES gs_console_manufacturer (site_id, slug),
  FOREIGN KEY (site_id, generation_slug) REFERENCES gs_console_generation (site_id, slug),
  KEY library_filters (site_id,state,manufacturer_slug,generation_slug,kind,first_release_year,slug),
  KEY library_period (site_id,state,first_release_year,slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_model (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  region_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(180) NOT NULL,
  model_code VARCHAR(120) NULL,
  release_on DATE NULL,
  release_precision ENUM('day','month','year','unknown') NOT NULL DEFAULT 'unknown',
  PRIMARY KEY (site_id, console_slug, slug),
  FOREIGN KEY (site_id, console_slug) REFERENCES gs_console (site_id, slug),
  FOREIGN KEY (site_id, region_slug) REFERENCES gs_console_region (site_id, slug),
  FOREIGN KEY (site_id, source_slug) REFERENCES gs_console_source (site_id, slug),
  CHECK ((release_on IS NULL) = (release_precision = 'unknown'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_specification (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  model_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  spec_key VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  label VARCHAR(160) NOT NULL,
  value_text VARCHAR(1000) NULL,
  value_number DECIMAL(22,6) NULL,
  unit VARCHAR(48) NULL,
  reference_on DATE NULL,
  confidence ENUM('official','estimate','reverse-engineered','unconfirmed') NOT NULL,
  source_locator VARCHAR(180) NULL,
  PRIMARY KEY (site_id, console_slug, model_slug, spec_key, source_slug),
  FOREIGN KEY (site_id, console_slug, model_slug) REFERENCES gs_console_model (site_id, console_slug, slug),
  FOREIGN KEY (site_id, source_slug) REFERENCES gs_console_source (site_id, slug),
  CHECK ((value_text IS NULL) <> (value_number IS NULL)),
  CHECK (value_number IS NULL OR (unit IS NOT NULL AND reference_on IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gs_console_image (
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  console_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  slot VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  source_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  asset_path VARCHAR(512) NOT NULL,
  credit VARCHAR(240) NOT NULL,
  license VARCHAR(120) NOT NULL,
  alt_text VARCHAR(220) NOT NULL,
  intrinsic_width SMALLINT UNSIGNED NOT NULL,
  intrinsic_height SMALLINT UNSIGNED NOT NULL,
  focal_x TINYINT UNSIGNED NOT NULL DEFAULT 50,
  focal_y TINYINT UNSIGNED NOT NULL DEFAULT 50,
  optical_scale TINYINT UNSIGNED NOT NULL DEFAULT 100,
  alpha_verified_at DATETIME(6) NULL,
  PRIMARY KEY (site_id, console_slug, slot),
  FOREIGN KEY (site_id, console_slug) REFERENCES gs_console (site_id, slug),
  FOREIGN KEY (site_id, source_slug) REFERENCES gs_console_source (site_id, slug),
  CHECK (intrinsic_width > 0 AND intrinsic_height > 0),
  CHECK (focal_x <= 100 AND focal_y <= 100 AND optical_scale BETWEEN 40 AND 150)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
