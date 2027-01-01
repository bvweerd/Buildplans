#!/usr/bin/env bash
# A real Nextcloud for the tests, with the app installed and the users "anna x@test" and bo (password Test-geheim-123).
# tools/nextcloud-server.sh <folder> [prepare]: downloads the pinned version there the first time, then serves on 127.0.0.1:8140.
# With `prepare` it stops after the installation, before the app is in it: CI keeps that folder (actions/cache).
set -euo pipefail
VERSION=35.0.4 PORT=8140 ROOT=$(cd "$(dirname "$0")/.." && pwd) DIR=${1:?folder} PASS=Test-geheim-123
mkdir -p "$DIR"; DIR=$(cd "$DIR" && pwd)
if [ ! -f "$DIR/ready" ]; then
  rm -rf "$DIR/nextcloud" "$DIR/data" # leftovers of an installation that broke off
  curl -fsSL "https://download.nextcloud.com/server/releases/nextcloud-$VERSION.tar.bz2" -o "$DIR/nc.tar.bz2"
  curl -fsSL "https://download.nextcloud.com/server/releases/nextcloud-$VERSION.tar.bz2.sha256" | awk -v f="$DIR/nc.tar.bz2" 'NR==1{print $1"  "f}' | sha256sum -c -
  tar xjf "$DIR/nc.tar.bz2" -C "$DIR" --no-same-owner; rm "$DIR/nc.tar.bz2"
  cd "$DIR/nextcloud"
  php occ maintenance:install --database sqlite --admin-user admin --admin-pass "$PASS" --data-dir "$DIR/data"
  php occ config:system:set trusted_domains 0 --value "127.0.0.1:$PORT"
  php occ config:system:set sqlite.journal_mode --value WAL
  php occ config:system:set has_internet_connection --type boolean --value false
  php occ app:disable firstrunwizard || true
  OC_PASS=$PASS php occ user:add --password-from-env --display-name Anna "anna x@test"
  OC_PASS=$PASS php occ user:add --password-from-env --display-name Bo bo
  touch "$DIR/ready"
fi
if [ "${2:-}" = prepare ]; then exit 0; fi
node "$ROOT/tools/nextcloud.mjs"
bash "$ROOT/site/nextcloud.sh" --package "$ROOT/tools/out/nextcloud/buildplans.tar.gz" "$DIR/nextcloud" # as somebody installs it, or updates it
cd "$DIR/nextcloud"
php occ config:app:set dav rateLimitCalendarCreation --type integer --value 100000 # the tests make more than 10 lists an hour
trap 'kill $(jobs -p) 2>/dev/null' EXIT
trap 'exit 0' TERM INT
PHP_CLI_SERVER_WORKERS=5 php -d opcache.enable=1 -d opcache.enable_cli=1 -S "127.0.0.1:$PORT" 2>"$DIR/server.log" &
wait
