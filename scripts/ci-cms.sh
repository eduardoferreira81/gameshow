#!/usr/bin/env bash
# Requires a newly provisioned loopback MariaDB instance with only the disposable DB below.
set -euo pipefail
umask 077
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
php=${CI_CMS_PHP:-php}
port=${CI_CMS_DB_PORT:?Set the port of the disposable loopback MariaDB}
password=${CI_CMS_DB_PASSWORD:?Set the password of the disposable MariaDB user}
[[ "$port" =~ ^[0-9]{1,5}$ ]]
work=$(mktemp -d)
site="$work/wordpress"
base=http://127.0.0.1:43318
cleanup() {
  status=$?
  if [[ -n "${web_pid:-}" ]]; then
    kill "$web_pid" 2>/dev/null || true
    wait "$web_pid" 2>/dev/null || true
  fi
  if (( status != 0 )) && [[ -f "$work/http.log" ]]; then
    tail -n 60 "$work/http.log" >&2
  fi
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT
if [[ -n "${CI_CMS_ASSET_DIR:-}" ]]; then
  # Optional local mirror/cache; byte-for-byte verification below remains mandatory.
  cp -- "$CI_CMS_ASSET_DIR/wp.tar.gz" "$CI_CMS_ASSET_DIR/wp-cli.phar" "$work/"
else
  curl --fail --silent --show-error --location --connect-timeout 12 --max-time 90 \
    --retry 2 --proto '=https' https://wordpress.org/wordpress-7.2.tar.gz -o "$work/wp.tar.gz"
  curl --fail --silent --show-error --location --connect-timeout 12 --max-time 90 \
    --retry 2 --proto '=https' https://github.com/wp-cli/wp-cli/releases/download/v3.0.1/wp-cli-3.0.1.phar -o "$work/wp-cli.phar"
fi
(cd "$work" && sha256sum -c <<'HASHES'
acacf7a3a824549863e0815ad0f6b2733af8e57483957d44144bf1ba0fa8fc40  wp.tar.gz
9fa301a5a49818abc77f5a0c70656978487cefc53150c1abc3ac2562d733a161  wp-cli.phar
HASHES
tar -xzf wp.tar.gz)
shim="$work/bin"
mkdir -p "$shim"
cat > "$shim/wp" <<'WRAPPER'
#!/usr/bin/env bash
exec "$CI_CMS_PHP_EXEC" -d sendmail_path=/bin/true "$CI_CMS_WP_CLI" --path="$CI_CMS_WP_ROOT" "$@"
WRAPPER
chmod 700 "$shim/wp"
export CI_CMS_PHP_EXEC="$php" CI_CMS_WP_CLI="$work/wp-cli.phar" CI_CMS_WP_ROOT="$site"
export PATH="$shim:$PATH"
for asset in plugins/gs-editorial-core plugins/gs-game-catalog themes/gameshow; do
  cp -a -- "$repo/wp-content/$asset" "$site/wp-content/$asset"
done
wp config create --dbname=gameshow_ci_qa --dbuser=gameshow_ci --dbhost="127.0.0.1:$port" \
  --dbprefix=gsci_ --dbcharset=utf8mb4 --skip-check --skip-salts --dbpass="$password"
wp config set WP_ENVIRONMENT_TYPE local
if wp core is-installed; then
  printf '%s\n' 'Refusing to run against an installed WordPress schema.' >&2
  exit 1
fi
wp core install --url="$base" --title=Gameshow-CI --admin_user=gameshow_ci_admin \
  --admin_email=gameshow-ci@example.invalid --skip-email \
  --admin_password="$(openssl rand -hex 24)"
wp option update home "$base"
wp option update siteurl "$base"
wp option update blog_public 0
wp rewrite structure '/%postname%/'
wp post delete 1 --force
wp plugin activate gs-editorial-core gs-game-catalog
wp theme activate gameshow
export GAMESHOW_DISPOSABLE_DB=yes
wp eval-file "$site/wp-content/plugins/gs-editorial-core/tests/article-repository.php" --skip-themes
wp eval-file "$site/wp-content/plugins/gs-editorial-core/tests/smoke.php" --skip-themes
wp eval-file "$site/wp-content/plugins/gs-editorial-core/tests/image-focus.php" --skip-themes
wp eval-file "$site/wp-content/plugins/gs-game-catalog/tests/editorial-links.php" --skip-themes
review_id=$(wp eval-file "$site/wp-content/plugins/gs-game-catalog/tests/review-facts.php" --skip-themes | sed -n 's/^Review fixture post ID: //p')
[[ "$review_id" =~ ^[1-9][0-9]*$ ]]
cat > "$work/router.php" <<'PHP'
<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$root = getenv('CI_CMS_WP_ROOT');
if (is_string($path) && $path !== '/' && is_file($root . $path)) {
    return false;
}
require $root . '/index.php';
PHP
"$php" -d sendmail_path=/bin/true -S 127.0.0.1:43318 -t "$site" "$work/router.php" >"$work/http.log" 2>&1 &
web_pid=$!
for ((i=0; i<30; i++)); do
  if curl -fsSL "$base/?p=$review_id" -o "$work/review.html" 2>/dev/null; then break; fi
  sleep .3
done
grep -Fq 'Nota editorial:' "$work/review.html"
grep -Fq 'Plataforma QA' "$work/review.html"
wp post update "$review_id" --post_password=private-ci-fixture
curl -fsSL "$base/?p=$review_id" -o "$work/review-protected.html"
if grep -Eq 'Nota editorial:|Plataforma QA' "$work/review-protected.html"; then
  printf '%s\n' 'Protected review leaked facts.' >&2
  exit 1
fi
GAMESHOW_TEST_URL="$base" bash "$repo/scripts/smoke-publication.sh"
printf '%s\n' 'CMS integration passed: repository, authenticated draft/review, review facts, public and protected HTML, publication without deploy.'
