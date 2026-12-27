#!/bin/sh
# Daily online SQLite backup for Birklik (keeps last 14 days)
set -e
TS=$(date +%Y%m%d_%H%M%S)
mkdir -p /opt/zilqa/backups
/opt/zilqa/backend/.venv/bin/python -c "import sqlite3; src=sqlite3.connect('/opt/zilqa/backend/db.sqlite3'); dst=sqlite3.connect('/opt/zilqa/backups/db_${TS}.sqlite3'); src.backup(dst); dst.close(); src.close()"
find /opt/zilqa/backups -name 'db_*.sqlite3' -mtime +14 -delete
