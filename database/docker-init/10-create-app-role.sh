#!/bin/sh
set -eu

: "${DB_APP_PASSWORD:?DB_APP_PASSWORD must be set for the application role}"

psql \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" \
    --set=app_password="$DB_APP_PASSWORD" \
    --file=/docker-entrypoint-initdb.d/10-create-app-role.sql
