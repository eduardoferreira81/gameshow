CREATE TABLE IF NOT EXISTS gs_commerce_click (
  click_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  article_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  offer_slug VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  clicked_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  converted_at DATETIME(6) NULL,
  amount DECIMAL(14,2) NULL,
  currency CHAR(3) CHARACTER SET ascii COLLATE ascii_bin NULL,
  evidence VARCHAR(1000) NULL,
  verified_by VARCHAR(120) NULL,
  KEY commerce_period (site_id,clicked_at),
  KEY commerce_offer (site_id,offer_slug,clicked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
