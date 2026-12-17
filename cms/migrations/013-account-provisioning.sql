CREATE TABLE IF NOT EXISTS gs_admin_account_event (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  site_id VARCHAR(63) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  account_id BIGINT UNSIGNED NOT NULL,
  event ENUM('provisioned','disabled') NOT NULL,
  role ENUM('contributor','editor','publisher','admin') NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  KEY account_audit (site_id,account_id,occurred_at),
  FOREIGN KEY (account_id) REFERENCES gs_admin_account (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
