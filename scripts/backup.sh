#!/usr/bin/env bash
# Back up the database and uploaded photos into ./backups (run from the project folder).
# Suggested cron (daily 03:30):  30 3 * * * cd /path/to/room && ./scripts/backup.sh >/dev/null 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp=$(date +%Y-%m-%d_%H%M)
docker compose exec -T db pg_dump -U room -d room --format=custom > "backups/db_${stamp}.dump"
docker run --rm -v room_uploads:/data:ro -v "$PWD/backups":/out alpine \
  tar czf "/out/uploads_${stamp}.tar.gz" -C /data .
# keep the last 14 of each
ls -1t backups/db_*.dump | tail -n +15 | xargs -r rm --
ls -1t backups/uploads_*.tar.gz | tail -n +15 | xargs -r rm --
echo "backup ok: backups/db_${stamp}.dump, backups/uploads_${stamp}.tar.gz"
