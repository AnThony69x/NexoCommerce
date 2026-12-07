#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

export PATH="/usr/local/bin:/usr/bin:/bin"
export GIT_TERMINAL_PROMPT=0
export APP_ENV=production
export COMPOSER_NO_INTERACTION=1

REPO="$HOME/proyecto/NexoCommerce"
DEPLOY="$HOME/proyecto/nexocommerce-deploy"
RELEASES="$DEPLOY/releases"
SHARED="$DEPLOY/shared"
STATE="$DEPLOY/state"

API="https://api.github.com/repos/AnThony69x/NexoCommerce"
WORKFLOW="docker-release.yml"
SERVICE="php8.5-fpm.service"
HEALTH="http://127.0.0.1:8000/up"

log() {
    printf '[%s] %s\n' "$(date '+%F %T')" "$*"
}

healthcheck() {
    for intento in $(seq 1 15); do
        if systemctl is-active --quiet "$SERVICE" &&
           curl -fsS --max-time 5 "$HEALTH" |
           jq -e '.status == "up"' >/dev/null; then
            return 0
        fi

        sleep 2
    done

    return 1
}

switch_link() {
    local destino="$1"
    local enlace="$2"
    local temporal="${enlace}.tmp.$$"

    ln -s "$destino" "$temporal"
    mv -Tf "$temporal" "$enlace"
}

# Impedir despliegues simultaneos
exec 9>"$STATE/deploy.lock"

if ! flock -n 9; then
    log "Otro despliegue esta en ejecucion."
    exit 0
fi

# Recuperar un despliegue interrumpido
PENDING="$STATE/pending-deploy"

if [[ -f "$PENDING" ]]; then
    log "Detectado un despliegue interrumpido."

    mapfile -t TRANSACTION < "$PENDING"

    RECOVERY_RELEASE="${TRANSACTION[0]:-}"
    RECOVERY_SHA="${TRANSACTION[1]:-}"

    if [[ ! -d "$RECOVERY_RELEASE" ]] ||
       [[ ! "$RECOVERY_SHA" =~ ^[a-f0-9]{40}$ ]]; then
        log "ERROR: Registro de recuperacion invalido."
        exit 1
    fi

    switch_link "$RECOVERY_RELEASE" "$DEPLOY/current"

    printf '%s\\n' "$RECOVERY_SHA" > "$STATE/deployed-commit.tmp"
    mv -f "$STATE/deployed-commit.tmp" "$STATE/deployed-commit"

    if sudo -n /usr/bin/systemctl restart "$SERVICE" &&
       healthcheck; then
        sync -f "$DEPLOY"
        rm -f "$PENDING"
        log "RECUPERACION EXITOSA: $RECOVERY_SHA"
        exit 0
    fi

    log "ERROR: No se pudo recuperar el servicio."
    exit 1
fi

# Obtener commit instalado
LOCAL_SHA=$(cat "$STATE/deployed-commit")

# Obtener commit remoto
REMOTE_SHA=$(git -C "$REPO" ls-remote \
    origin refs/heads/main | awk '{print $1}')

if [[ ! "$REMOTE_SHA" =~ ^[a-f0-9]{40}$ ]]; then
    log "ERROR: Commit remoto invalido."
    exit 1
fi

log "Commit instalado: $LOCAL_SHA"
log "Commit remoto:    $REMOTE_SHA"

if [[ "$LOCAL_SHA" == "$REMOTE_SHA" ]]; then
    log "No hay actualizaciones disponibles."
    exit 0
fi

# No repetir automaticamente una version fallida
if [[ -f "$STATE/failed-commit" ]] &&
   [[ "$(cat "$STATE/failed-commit")" == "$REMOTE_SHA" ]]; then
    log "Version bloqueada por un despliegue anterior fallido."
    exit 0
fi

# Verificar resultado del CI
RESPONSE=$(curl -fsS \
    --connect-timeout 10 \
    --max-time 30 \
    -H "Accept: application/vnd.github+json" \
    "$API/actions/workflows/$WORKFLOW/runs?branch=main&event=push&head_sha=$REMOTE_SHA&per_page=10")

RESULT=$(jq -r --arg sha "$REMOTE_SHA" '
    [.workflow_runs[]
        | select(
            .head_sha == $sha
            and .head_branch == "main"
            and .event == "push"
        )]
    | sort_by(.created_at)
    | last
    | if . == null then "not_found"
      elif .status != "completed" then .status
      else .conclusion
      end
' <<< "$RESPONSE")

log "Estado del CI: $RESULT"

if [[ "$RESULT" != "success" ]]; then
    log "Despliegue no autorizado."
    exit 0
fi

# Verificar recursos persistentes
for recurso in .env secrets app logs sessions; do
    if [[ ! -e "$SHARED/$recurso" ]]; then
        log "ERROR: Recurso compartido ausente: $recurso"
        exit 1
    fi
done

# Descargar commit aprobado sin modificar el checkout original
git -C "$REPO" fetch origin main

if ! git -C "$REPO" merge-base --is-ancestor \
    "$REMOTE_SHA" origin/main; then
    log "ERROR: El commit aprobado ya no pertenece a main."
    exit 1
fi

OLD_RELEASE=$(readlink -f "$DEPLOY/current")

NEW_RELEASE="$RELEASES/$REMOTE_SHA/backend"

if [[ -e "$RELEASES/$REMOTE_SHA" ]]; then
    PREVIOUS_RELEASE=$(readlink -f "$DEPLOY/previous" 2>/dev/null || true)

    if [[ "$NEW_RELEASE" == "$OLD_RELEASE" ]] ||
       [[ "$NEW_RELEASE" == "$PREVIOUS_RELEASE" ]]; then
        log "ERROR: La version esta protegida."
        exit 1
    fi

    log "Limpiando preparacion incompleta."
    rm -rf -- "$RELEASES/$REMOTE_SHA"
fi

mkdir -p "$NEW_RELEASE"

log "Preparando nueva version..."

git -C "$REPO" archive "$REMOTE_SHA" backend |
    tar -x -C "$RELEASES/$REMOTE_SHA"

cd "$NEW_RELEASE"

# Evitar sobrescribir configuraciones sensibles rastreadas
if [[ -e .env || -L .env || -e secrets || -L secrets ]]; then
    log "ERROR: La version contiene configuracion sensible."
    exit 1
fi

# Enlazar recursos persistentes
ln -s "$SHARED/.env" .env
ln -s "$SHARED/secrets" secrets

rm -rf storage/app storage/logs storage/framework/sessions

ln -s "$SHARED/app" storage/app
ln -s "$SHARED/logs" storage/logs
ln -s "$SHARED/sessions" storage/framework/sessions

mkdir -p storage/framework/cache/data
mkdir -p storage/framework/views
mkdir -p bootstrap/cache

log "Instalando dependencias de produccion..."

composer install \
    --no-dev \
    --prefer-dist \
    --no-interaction \
    --no-progress \
    --optimize-autoloader

composer check-platform-reqs --no-dev

log "Auditando dependencias de produccion..."
composer audit --locked --no-dev

log "Verificando PostgreSQL..."

if ! php artisan bd:verificar; then
    log "Base de datos no disponible o incompatible."
    log "Se conserva la version actual."
    cd "$DEPLOY"
    rm -rf -- "$RELEASES/$REMOTE_SHA"
    exit 1
fi

log "Preparando configuracion Laravel..."

php artisan config:cache

# Confirmar que main no cambio durante la preparacion
CURRENT_REMOTE=$(git -C "$REPO" ls-remote \
    origin refs/heads/main | awk '{print $1}')

if [[ "$CURRENT_REMOTE" != "$REMOTE_SHA" ]]; then
    log "Main cambio durante la preparacion. Despliegue aplazado."
    cd "$DEPLOY"
    rm -rf -- "$RELEASES/$REMOTE_SHA"
    exit 0
fi

# Registrar transaccion antes de modificar current
printf '%s\\n%s\\n' "$OLD_RELEASE" "$LOCAL_SHA" > "$PENDING.tmp"
mv -f "$PENDING.tmp" "$PENDING"
sync -f "$DEPLOY"

log "Activando nueva version..."

switch_link "$OLD_RELEASE" "$DEPLOY/previous"

printf '%s\n' "$LOCAL_SHA" > "$STATE/previous-commit"

switch_link "$NEW_RELEASE" "$DEPLOY/current"

if sudo -n /usr/bin/systemctl restart "$SERVICE" &&
   healthcheck; then

    printf '%s\n' "$REMOTE_SHA" > "$STATE/deployed-commit.tmp"
    mv -f "$STATE/deployed-commit.tmp" "$STATE/deployed-commit"

    rm -f "$STATE/failed-commit"

    sync -f "$DEPLOY"
    rm -f "$PENDING"

    log "DESPLIEGUE EXITOSO: $REMOTE_SHA"
    exit 0
fi

log "ERROR: Fallo la nueva version. Ejecutando rollback."

switch_link "$OLD_RELEASE" "$DEPLOY/current"

printf '%s\n' "$REMOTE_SHA" > "$STATE/failed-commit"

sudo -n /usr/bin/systemctl restart "$SERVICE"

if healthcheck; then
    sync -f "$DEPLOY"
    rm -f "$PENDING"
    log "ROLLBACK EXITOSO: $LOCAL_SHA"
else
    log "ERROR CRITICO: Fallo tambien el rollback."
fi

exit 1
