#!/usr/bin/env bash
# Use an isolated local WordPress install and database. Never point at a real site.
set -euo pipefail
base=${GAMESHOW_TEST_URL:-http://127.0.0.1:43318}
[[ "$base" =~ ^http://(127\.0\.0\.1|localhost):[0-9]+$ && "${GAMESHOW_DISPOSABLE_DB:-}" == yes ]]
[[ "$(wp eval 'echo wp_get_environment_type();')" == local ]]
[[ "$(wp option get blog_public)" == 0 ]]
[[ "$(wp option get home)" == "$base" ]]
temp=$(mktemp -d)
id=''
uid=''
cleanup() {
  [[ -z "$id" ]] || wp post delete "$id" --force >/dev/null
  [[ -z "$uid" ]] || wp user delete "$uid" --yes >/dev/null
  rm -f "$temp/body" "$temp/feed" "$temp/json"
  rmdir "$temp"
}
trap cleanup EXIT
seed=$(openssl rand -hex 6)
name="editorial_qa_${seed}"
title="Exemplo descartavel de publicacao ${seed}"
key="d191b265-a6fc-41d9-85c2-${seed}"
uid=$(GAMESHOW_QA_LOGIN="$name" wp eval '$login=getenv("GAMESHOW_QA_LOGIN"); $user=wp_insert_user(["user_login"=>$login,"user_email"=>$login . "@example.invalid","user_pass"=>wp_generate_password(32),"role"=>"contributor"]); if(is_wp_error($user)) { WP_CLI::error($user->get_error_message()); } echo $user;')
secret=$(wp user application-password create "$uid" "isolated-qa" --porcelain)
payload="{\"title\":\"$title\",\"content\":\"<p>Demonstração de fluxo editorial descartável.</p>\",\"status\":\"publish\"}"
route="$base/wp-json/editorial/v1/articles"
status=$(curl -sS -o "$temp/json" -w '%{http_code}' -H 'Content-Type: application/json' -H "Idempotency-Key: $key" -d "$payload" "$route")
[[ "$status" == 401 || "$status" == 403 ]]
status=$(curl -sS -o "$temp/json" -w '%{http_code}' -u "$name:$secret" -H 'Content-Type: application/json' -H "Idempotency-Key: $key" -d "$payload" "$route")
[[ "$status" == 201 ]]
id=$(python3 -c 'import json,sys; x=json.load(sys.stdin); assert x["status"]=="draft"; print(int(x["id"]))' < "$temp/json")
curl -fsS "$base/" -o "$temp/body"
! grep -Fq "$title" "$temp/body"
curl -fsS "$base/feed/" -o "$temp/feed"
! grep -Fq "$title" "$temp/feed"
wp post update "$id" --post_status=publish >/dev/null
curl -fsS "$base/" -o "$temp/body"
grep -Fq "$title" "$temp/body"
curl -fsS "$base/feed/" -o "$temp/feed"
grep -Fq "$title" "$temp/feed"
wp post update "$id" --post_status=draft >/dev/null
curl -fsS "$base/" -o "$temp/body"
! grep -Fq "$title" "$temp/body"
printf '%s\n' 'HTTP: anonymous refused, contributor draft, publish in HTML/RSS, withdraw from home; no build or deploy.'
