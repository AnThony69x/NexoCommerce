#!/usr/bin/env bash

set -Eeuo pipefail
umask 022

export PATH="/home/user/.local/share/fnm/node-versions/v24.21.0/installation/bin:/usr/local/bin:/usr/bin:/bin"
export GIT_TERMINAL_PROMPT=0
export CI=true
export VITE_API_URL=/api/v1

REPO="$HOME/proyecto/NexoCommerce"
DEPLOY="/var/www/nexocommerce"
RELEASES="$DEPLOY/releases"
STATE="$DEPLOY/state"
BUILD="$HOME/proyecto/nexocommerce-frontend-build"

API="https://api.github.com/repos/AnThony69x/NexoCommerce"
WORKFLOW="docker-release.yml"

log() {
    printf '[%s] %s\n' "$(date '+%F %T')" "$*"
}

switch_link() {
    local destino="$1"
    local enlace="$2"

    ln -s "$destino" "${enlace}.tmp.$$"
    mv -Tf "${enlace}.tmp.$$" "$enlace"
}

healthcheck() {
    curl -fsS --max-time 10 \
        http://127.0.0.1/health |
        jq -e '.status == "up"' >/dev/null &&
    curl -fsS --max-time 10 \
        http://127.0.0.1/index.html |
        cmp -s - "$DEPLOY/current/index.html"
}

# Impedir despliegues simultaneos
exec 9>"$STATE/deploy.lock"

if ! flock -n 9; then
    log "Otro despliegue esta en ejecucion."
    exit 0
fi

# El enlace current es la referencia de la version activa
LOCAL_SHA="none"

if [[ -L "$DEPLOY/current" ]]; then
    LOCAL_SHA=$(basename "$(readlink -f "$DEPLOY/current")")
fi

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

if [[ -f "$STATE/failed-commit" ]] &&
   [[ "$(cat "$STATE/failed-commit")" == "$REMOTE_SHA" ]]; then
    log "Version bloqueada por un despliegue fallido."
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

git -C "$REPO" fetch origin main

if ! git -C "$REPO" merge-base --is-ancestor \
    "$REMOTE_SHA" origin/main; then
    log "ERROR: Commit fuera de main."
    exit 1
fi

# Preparar compilacion aislada
mkdir -p "$BUILD"

BUILD_DIR="$BUILD/$REMOTE_SHA"
NEW_RELEASE="$RELEASES/$REMOTE_SHA"

OLD_RELEASE=$(readlink -f "$DEPLOY/current" 2>/dev/null || true)
PREVIOUS_RELEASE=$(readlink -f "$DEPLOY/previous" 2>/dev/null || true)

# Limpiar preparaciones incompletas
rm -rf -- "$BUILD_DIR"

if [[ -e "$NEW_RELEASE" ]]; then
    if [[ "$NEW_RELEASE" == "$OLD_RELEASE" ]] ||
       [[ "$NEW_RELEASE" == "$PREVIOUS_RELEASE" ]]; then
        log "ERROR: Version protegida."
        exit 1
    fi

    rm -rf -- "$NEW_RELEASE"
fi

mkdir -p "$BUILD_DIR"

log "Extrayendo codigo aprobado..."

git -C "$REPO" archive "$REMOTE_SHA" frontend-web |
    tar -x -C "$BUILD_DIR"

cd "$BUILD_DIR/frontend-web"

log "Version de Node.js: $(node --version)"
log "Version de npm: $(npm --version)"

log "Instalando dependencias..."

npm ci --no-audit --no-fund

log "Auditando dependencias..."

npm audit --audit-level=moderate

log "Compilando frontend..."

npm run build

test -s dist/index.html
test -d dist/assets

log "Preparando archivos estaticos..."

mkdir -p "$NEW_RELEASE"

rsync -a dist/ "$NEW_RELEASE/"

# Permitir lectura por nginx
chmod -R a+rX "$NEW_RELEASE"

# Verificar que main no cambio durante la compilacion
CURRENT_REMOTE=$(git -C "$REPO" ls-remote \
    origin refs/heads/main | awk '{print $1}')

if [[ "$CURRENT_REMOTE" != "$REMOTE_SHA" ]]; then
    log "Main cambio durante la preparacion."
    exit 0
fi

# Conservar la version anterior
if [[ -L "$DEPLOY/current" && -d "$OLD_RELEASE" ]]; then
    switch_link "$OLD_RELEASE" "$DEPLOY/previous"
fi

log "Activando nueva version..."

switch_link "$NEW_RELEASE" "$DEPLOY/current"

if healthcheck; then
    printf '%s\n' "$REMOTE_SHA" > "$STATE/deployed-commit.tmp"
    mv -f "$STATE/deployed-commit.tmp" "$STATE/deployed-commit"

    rm -f "$STATE/failed-commit"

    cd "$HOME"
    rm -rf -- "$BUILD_DIR"

    log "DESPLIEGUE FRONTEND EXITOSO: $REMOTE_SHA"
    exit 0
fi

log "ERROR: Health check fallido."

if [[ -d "$OLD_RELEASE" ]]; then
    switch_link "$OLD_RELEASE" "$DEPLOY/current"
    log "Version anterior restaurada."
else
    rm -f "$DEPLOY/current"
    log "No existe una version anterior."
fi

printf '%s\n' "$REMOTE_SHA" > "$STATE/failed-commit"

exit 1
