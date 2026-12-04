#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_NAME="${VALIDATION_PROJECT:-nexocommerce-validation-$(date +%Y%m%d%H%M%S)-$$}"
TEMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/nexocommerce-validation.XXXXXX")"
ENV_FILE="$TEMP_DIR/compose.env"
STARTED_PROJECT=0
BUILT_IMAGES=0
FAILURES=0
declare -A STATUS=()
declare -A DETAILS=()
declare -a CHECKS=(
  docker_context
  docker_engine
  required_files
  secret_scan
  test_environment
  project_isolation
  compose_syntax
  compose_contexts
  image_builds
  postgres_start
  initial_migrations
  repeat_migrations
  database_roles
  backup_restore
  restore_roles
  app_start
  healthchecks
  endpoint_up
  frontend_http
  spa_route
  api_route
  api_route_after_recreate
  database_backed_api
  multimedia_persistence
  postgres_persistence
  no_published_ports
  cleanup
)

for check in "${CHECKS[@]}"; do
  STATUS["$check"]=SKIP
  DETAILS["$check"]="not reached"
done

step() {
  local check="$1" description="$2"
  shift 2
  if "$@"; then
    STATUS["$check"]=PASS
    DETAILS["$check"]="$description"
    return 0
  fi
  STATUS["$check"]=FAIL
  DETAILS["$check"]="$description"
  FAILURES=$((FAILURES + 1))
  return 1
}

dc() {
  docker compose \
    --project-name "$PROJECT_NAME" \
    --project-directory "$ROOT_DIR" \
    --env-file "$ENV_FILE" \
    -f "$ROOT_DIR/docker-compose.coolify.yml" \
    -f "$ROOT_DIR/docker-compose.validation.yml" \
    "$@"
}

cleanup() {
  local original_status=$?
  trap - EXIT

  if (( STARTED_PROJECT )); then
    if dc down --volumes --remove-orphans >/dev/null 2>&1; then
      STATUS[cleanup]=PASS
      DETAILS[cleanup]="removed only Compose project $PROJECT_NAME and its named volumes"
    else
      STATUS[cleanup]=FAIL
      DETAILS[cleanup]="Compose cleanup failed for project $PROJECT_NAME; no global cleanup was run"
      FAILURES=$((FAILURES + 1))
    fi
  else
    STATUS[cleanup]=SKIP
    DETAILS[cleanup]="no project resources were started"
  fi

  if (( BUILT_IMAGES )); then
    local image image_cleanup_failed=0
    for image in "$PROJECT_NAME-backend" "$PROJECT_NAME-frontend" "$PROJECT_NAME-migrate"; do
      if docker image inspect "$image" >/dev/null 2>&1 && ! docker image rm "$image" >/dev/null 2>&1; then
        image_cleanup_failed=1
      fi
    done
    if (( image_cleanup_failed )); then
      DETAILS[cleanup]+="; project-tagged validation images could not be removed"
      STATUS[cleanup]=FAIL
      FAILURES=$((FAILURES + 1))
    elif (( ! STARTED_PROJECT )); then
      STATUS[cleanup]=PASS
      DETAILS[cleanup]="removed only image tags owned by validation project $PROJECT_NAME"
    fi
  fi

  if [[ -n "${TEMP_DIR:-}" && -d "$TEMP_DIR" ]]; then
    rm -rf -- "$TEMP_DIR"
  fi

  printf '\nValidación Coolify — proyecto %s\n' "$PROJECT_NAME"
  for check in "${CHECKS[@]}"; do
    printf '%-24s %-4s %s\n' "$check" "${STATUS[$check]}" "${DETAILS[$check]}"
  done

  if (( original_status != 0 || FAILURES > 0 )); then
    exit 1
  fi
  exit 0
}
trap cleanup EXIT

required_files() {
  local path
  for path in \
    docker-compose.coolify.yml \
    docker-compose.validation.yml \
    .env.coolify.example \
    backend/Dockerfile \
    backend/.dockerignore \
    frontend-web/Dockerfile \
    frontend-web/.dockerignore \
    frontend-web/docker/nginx.conf \
    frontend-web/package-lock.json \
    database/docker-init/10-create-app-role.sh \
    database/docker-init/10-create-app-role.sql \
    tailscale/serve/serve.json; do
    [[ -f "$ROOT_DIR/$path" ]] || return 1
  done
  command -v python3 >/dev/null 2>&1 || return 1
  grep -Eq '^\.env(\.\*)?$' "$ROOT_DIR/frontend-web/.dockerignore" || return 1
  grep -Eq '^\.env(\.\*)?$' "$ROOT_DIR/backend/.dockerignore" || return 1
}

infrastructure_has_no_secrets() {
  python3 - "$ROOT_DIR" <<'PY'
from pathlib import Path
import re, sys

root = Path(sys.argv[1])
paths = [root / ".env.coolify.example", root / "docker-compose.coolify.yml", root / "tailscale/serve/serve.json"]
text = "\n".join(path.read_text() for path in paths)
patterns = [
    r"tskey-(?:auth|api)-[A-Za-z0-9]{20,}",
    r"base64:[A-Za-z0-9+/]{40,}={0,2}",
    r"(?m)^(?:DB_ADMIN_PASSWORD|DB_APP_PASSWORD|MAIL_PASSWORD|GOOGLE_CLIENT_SECRET|MULTIMEDIA_SFTP_KEY)=(?!REPLACE_)[^\s#]{16,}$",
]
if any(re.search(pattern, text) for pattern in patterns):
    print("possible inline secret found in Coolify infrastructure files", file=sys.stderr)
    raise SystemExit(1)
PY
}

docker_context_available() {
  command -v docker >/dev/null 2>&1 || return 1
  docker context ls --format '{{.Name}}' >/dev/null 2>&1 || return 1
  docker context show >/dev/null 2>&1 || return 1
  if [[ -n "${DOCKER_CONTEXT:-}" ]]; then
    printf 'DOCKER_CONTEXT is set (value suppressed)\n'
  elif [[ -n "${DOCKER_HOST:-}" ]]; then
    printf 'DOCKER_HOST is set (value suppressed)\n'
  else
    printf 'Docker CLI default context selected\n'
  fi
}

docker_engine_available() {
  local server_version compose_version
  server_version="$(docker info --format '{{.ServerVersion}}' 2>/dev/null)" || return 1
  compose_version="$(docker compose version --short 2>/dev/null)" || return 1
  [[ -n "$server_version" && -n "$compose_version" ]] || return 1
  printf 'Docker Engine %s; Compose %s\n' "$server_version" "$compose_version"
}

make_test_environment() {
  local app_key admin_password app_password
  command -v openssl >/dev/null 2>&1 || return 1
  app_key="$(openssl rand -base64 32 | tr -d '\n')"
  admin_password="$(openssl rand -hex 32)"
  app_password="$(openssl rand -hex 32)"

  cat >"$ENV_FILE" <<EOF
APP_NAME=NexoCommerceValidation
APP_KEY=base64:$app_key
APP_URL=http://127.0.0.1
CORS_ALLOWED_ORIGINS=http://127.0.0.1
DB_DATABASE=nexocommerce_validation
DB_ADMIN_USERNAME=nexo_admin
DB_ADMIN_PASSWORD=$admin_password
DB_APP_PASSWORD=$app_password
MULTIMEDIA_PUBLIC_BASE_URL=http://127.0.0.1/api/v1/multimedia/publico
VITE_API_URL=/api/v1
TS_AUTHKEY=validation-placeholder-unused
TAILSCALE_HOSTNAME=nexocommerce-validation
MAIL_MAILER=log
EOF
  chmod 600 "$ENV_FILE"
}

project_is_unused() {
  local existing image
  existing="$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT_NAME")"
  [[ -z "$existing" ]] || return 1
  existing="$(docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT_NAME")"
  [[ -z "$existing" ]] || return 1
  existing="$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT_NAME")"
  [[ -z "$existing" ]] || return 1
  for image in "$PROJECT_NAME-backend" "$PROJECT_NAME-frontend" "$PROJECT_NAME-migrate"; do
    if docker image inspect "$image" >/dev/null 2>&1; then
      return 1
    fi
  done
  return 0
}

compose_contexts_are_isolated() {
  dc --profile maintenance config --format json | python3 -c '
import json, os, sys
try:
    cfg = json.load(sys.stdin)
except (json.JSONDecodeError, UnicodeDecodeError) as exc:
    raise SystemExit("could not parse normalized Compose JSON: " + str(exc))
if not isinstance(cfg, dict):
    raise SystemExit("normalized Compose JSON is not a mapping")
services = cfg.get("services")
if not isinstance(services, dict):
    raise SystemExit("normalized Compose JSON has no services mapping")
expected_services = {"database", "backend", "migrate", "frontend", "tailscale"}
missing = sorted(expected_services - services.keys())
if missing:
    present = ", ".join(sorted(services)) or "none"
    raise SystemExit(
        "normalized Compose model is missing required service(s): " + ", ".join(missing)
        + "; found: " + present
        + ". Ensure config is rendered with --profile maintenance."
    )
for name in expected_services:
    if not isinstance(services[name], dict):
        raise SystemExit("service " + name + " is not a mapping in normalized Compose JSON")
migration_profiles = services["migrate"].get("profiles") or []
if not isinstance(migration_profiles, list):
    raise SystemExit("service migrate has an invalid profiles declaration")
if "maintenance" not in migration_profiles:
    raise SystemExit("service migrate is present but is not assigned to profile maintenance")
for name, expected in (("backend", "backend"), ("migrate", "backend"), ("frontend", "frontend-web")):
    service = services[name]
    build = service.get("build")
    if not isinstance(build, dict):
        raise SystemExit("service " + name + " has no valid build configuration")
    context = build.get("context")
    if not isinstance(context, str) or not context:
        raise SystemExit("service " + name + " has no valid build context")
    dockerfile = build.get("dockerfile", "Dockerfile")
    if not isinstance(dockerfile, str) or not dockerfile:
        raise SystemExit("service " + name + " has no valid Dockerfile path")
    if os.path.basename(context.rstrip("/")) != expected:
        raise SystemExit("unexpected build context for " + name)
    if not os.path.isfile(os.path.join(context, dockerfile)):
        raise SystemExit("missing Dockerfile for " + name)
if services["frontend"].get("network_mode"):
    raise SystemExit("validation overlay did not detach frontend from the Tailscale namespace")
frontend_networks = services["frontend"].get("networks") or {}
if not isinstance(frontend_networks, (dict, list)) or "app" not in frontend_networks:
    raise SystemExit("validation frontend is not connected to the app network")
stub = services["tailscale"]
if not isinstance(stub.get("image"), str) or not stub["image"].startswith("alpine:"):
    raise SystemExit("validation Tailscale replacement is not active")
if stub.get("network_mode") != "none" or stub.get("networks"):
    raise SystemExit("validation Alpine stub must have no network attachment")
if stub.get("environment"):
    raise SystemExit("validation Alpine stub inherited environment variables/secrets")
if stub.get("volumes"):
    raise SystemExit("validation Alpine stub inherited Tailscale mounts")
if stub.get("entrypoint") != ["/bin/sh", "-c"]:
    raise SystemExit("validation Alpine stub has an unexpected entrypoint")
if stub.get("command") != ["while true; do sleep 3600; done"]:
    raise SystemExit("validation Alpine stub has an unexpected command")
healthcheck = stub.get("healthcheck") or {}
if not isinstance(healthcheck, dict) or healthcheck.get("test") != ["CMD-SHELL", "true"]:
    raise SystemExit("validation Alpine stub has an unexpected healthcheck")
if stub.get("restart") != "no":
    raise SystemExit("validation Alpine stub has an unexpected restart policy")
for key in ("secrets", "configs", "devices", "cap_add", "privileged"):
    if stub.get(key):
        raise SystemExit("validation Alpine stub inherited Tailscale-specific option: " + key)
if any(service.get("ports") for service in services.values()):
    raise SystemExit("validation Compose publishes a host port")
volumes = cfg.get("volumes") or {}
if not isinstance(volumes, dict):
    raise SystemExit("normalized Compose JSON has no volumes mapping")
if any(not isinstance(volume, dict) or volume.get("external") for volume in volumes.values()):
    raise SystemExit("validation Compose references an external volume")
network_defs = cfg.get("networks") or {}
if not isinstance(network_defs, dict):
    raise SystemExit("normalized Compose JSON has no networks mapping")
if any(not isinstance(network, dict) or network.get("external") for network in network_defs.values()):
    raise SystemExit("validation Compose references an external/invalid network")
data_network = network_defs.get("data") or {}
if not isinstance(data_network, dict) or not data_network.get("internal"):
    raise SystemExit("database network is not internal")
database_networks = services["database"].get("networks") or {}
if not isinstance(database_networks, (dict, list)) or set(database_networks) != {"data"}:
    raise SystemExit("database is attached to an unexpected network")
backend_networks = services["backend"].get("networks") or {}
if not isinstance(backend_networks, (dict, list)) or not {"app", "data"}.issubset(set(backend_networks)):
    raise SystemExit("backend is missing its private application/database networks")
'
}

wait_healthy() {
  local service="$1" timeout_seconds="${2:-180}" id state elapsed=0
  id="$(dc ps -q "$service")"
  [[ -n "$id" ]] || return 1
  while (( elapsed < timeout_seconds )); do
    state="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id" 2>/dev/null || true)"
    [[ "$state" == healthy ]] && return 0
    [[ "$state" == exited || "$state" == dead ]] && return 1
    sleep 2
    elapsed=$((elapsed + 2))
  done
  return 1
}

database_command() {
  local sql="$1" database_name="${2:-nexocommerce_validation}"
  dc exec -T database psql \
    -U nexo_admin \
    -d "$database_name" \
    -v ON_ERROR_STOP=1 \
    -Atc "$sql"
}

database_query_is_one() {
  local sql="$1" database_name="${2:-nexocommerce_validation}"
  local result
  result="$(database_command "$sql" "$database_name")" || return 1
  [[ "$result" == 1 ]]
}

no_container_ports_published() {
  local service id bindings
  for service in database backend frontend tailscale; do
    id="$(dc ps -q "$service")"
    [[ -n "$id" ]] || return 1
    bindings="$(docker inspect --format '{{range $port, $items := .HostConfig.PortBindings}}{{range $items}}{{if .HostPort}}{{.HostPort}} {{end}}{{end}}{{end}}' "$id")"
    [[ -z "$bindings" ]] || return 1
  done
}

printf 'Validando configuración aislada de Coolify en %s\n' "$ROOT_DIR"
printf 'Proyecto Compose: %s\n' "$PROJECT_NAME"

step required_files "Coolify, Tailscale, Dockerfiles y lockfiles presentes" required_files || exit 1
step secret_scan "sin secretos inline en la plantilla/Compose/Serve de Coolify" infrastructure_has_no_secrets || exit 1

if ! docker_context_available >/dev/null 2>&1; then
  STATUS[docker_context]=SKIP
  DETAILS[docker_context]="Docker CLI/contexto no accesible; se omitió sin cambiar DOCKER_HOST/DOCKER_CONTEXT"
  STATUS[docker_engine]=SKIP
  DETAILS[docker_engine]="sin Docker Engine accesible"
  exit 0
fi
STATUS[docker_context]=PASS
DETAILS[docker_context]="contexto Docker consultado; no se modificaron DOCKER_HOST/DOCKER_CONTEXT"

if ! docker_engine_available >/dev/null 2>&1; then
  STATUS[docker_engine]=SKIP
  DETAILS[docker_engine]="el contexto está definido, pero el Engine/plugin Compose no responde"
  exit 0
fi
STATUS[docker_engine]=PASS
DETAILS[docker_engine]="Docker Engine y plugin Compose disponibles"

step test_environment "credenciales temporales generadas en archivo 0600 fuera del repositorio" make_test_environment || exit 1
step project_isolation "nombre Compose libre de contenedores, redes y volúmenes previos" project_is_unused || exit 1
step compose_syntax "docker compose --profile maintenance config --quiet" \
  dc --profile maintenance config --quiet || exit 1
step compose_contexts "contextos backend/frontend, redes y ausencia de puertos externos" compose_contexts_are_isolated || exit 1
BUILT_IMAGES=1
step image_builds "build de imágenes Laravel y frontend con Dockerfiles reales" dc build backend frontend || exit 1

STARTED_PROJECT=1
step postgres_start "PostgreSQL aislado inicia y queda healthy" dc up -d database || exit 1
step postgres_start "PostgreSQL aislado inicia y queda healthy" wait_healthy database || exit 1

step initial_migrations "migraciones Laravel ejecutadas en la base de validación" dc --profile maintenance run --rm migrate || exit 1
step initial_migrations "migraciones Laravel ejecutadas en la base de validación" database_command "GRANT CONNECT ON DATABASE nexocommerce_validation TO nexo_backend; GRANT nexo_app TO nexo_backend;" || exit 1
step repeat_migrations "segunda ejecución migrate --force no reejecuta ni daña el esquema" dc --profile maintenance run --rm migrate || exit 1

step database_roles "rol runtime no superusuario, hereda nexo_app y tiene permisos mínimos" \
  database_query_is_one "SELECT (rolcanlogin AND rolinherit AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls AND pg_has_role('nexo_backend','nexo_app','member') AND has_database_privilege('nexo_backend',current_database(),'CONNECT') AND has_schema_privilege('nexo_backend','auth','USAGE') AND has_table_privilege('nexo_backend','auth.roles','SELECT') AND has_table_privilege('nexo_backend','auth.roles','INSERT') AND has_table_privilege('nexo_backend','auth.roles','UPDATE') AND has_table_privilege('nexo_backend','auth.roles','DELETE') AND has_sequence_privilege('nexo_backend',pg_get_serial_sequence('auth.roles','id'),'USAGE') AND (SELECT nspowner=(SELECT oid FROM pg_roles WHERE rolname='nexo_admin') FROM pg_namespace WHERE nspname='auth') AND (SELECT relowner=(SELECT oid FROM pg_roles WHERE rolname='nexo_admin') FROM pg_class WHERE oid='auth.roles'::regclass) AND NOT has_table_privilege('nexo_backend','auditoria_control.politicas','SELECT'))::int FROM pg_roles WHERE rolname='nexo_backend'" || exit 1

create_restore_database() {
  database_command "CREATE DATABASE nexocommerce_restore_validation OWNER nexo_admin" >/dev/null
}

backup_restore_database() {
  dc exec -T database pg_dump -U nexo_admin -d nexocommerce_validation -Fc >"$TEMP_DIR/database.dump"
  [[ -s "$TEMP_DIR/database.dump" ]] || return 1
  dc exec -T database pg_restore -U nexo_admin -d nexocommerce_restore_validation --exit-on-error <"$TEMP_DIR/database.dump"
}

step backup_restore "dump de prueba y restauración en una segunda base aislada" create_restore_database || exit 1
step backup_restore "dump de prueba y restauración en una segunda base aislada" backup_restore_database || exit 1
step restore_roles "permisos, ownership y membresía se conservan en la restauración" \
  database_query_is_one "SELECT (pg_has_role('nexo_backend','nexo_app','member') AND has_schema_privilege('nexo_backend','auth','USAGE') AND has_table_privilege('nexo_backend','auth.roles','SELECT') AND has_sequence_privilege('nexo_backend',pg_get_serial_sequence('auth.roles','id'),'USAGE') AND (SELECT nspowner=(SELECT oid FROM pg_roles WHERE rolname='nexo_admin') FROM pg_namespace WHERE nspname='auth') AND (SELECT relowner=(SELECT oid FROM pg_roles WHERE rolname='nexo_admin') FROM pg_class WHERE oid='auth.roles'::regclass))::int" nexocommerce_restore_validation || exit 1
step restore_roles "migrate sobre la base restaurada es no-op" \
  dc --profile maintenance run --rm -e DB_DATABASE=nexocommerce_restore_validation migrate || exit 1

step postgres_persistence "marca de prueba preparada en PostgreSQL aislado" \
  database_command "CREATE TABLE IF NOT EXISTS public.coolify_validation_marker (id integer PRIMARY KEY); INSERT INTO public.coolify_validation_marker VALUES (1) ON CONFLICT DO NOTHING;" || exit 1

step app_start "Laravel, frontend y namespace Tailscale simulado iniciados" dc up -d backend frontend || exit 1
step healthchecks "backend, frontend y sustituto local de Tailscale quedan healthy" wait_healthy backend || exit 1
step healthchecks "backend, frontend y sustituto local de Tailscale quedan healthy" wait_healthy frontend || exit 1
step healthchecks "backend, frontend y sustituto local de Tailscale quedan healthy" wait_healthy tailscale || exit 1

step endpoint_up "GET /up responde a través de NGINX" dc exec -T frontend wget -q -O /dev/null http://127.0.0.1/up || exit 1
step frontend_http "NGINX frontend responde en HTTP local" dc exec -T frontend wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
step spa_route "ruta profunda /catalogo devuelve el index de la SPA" \
  dc exec -T frontend sh -ec 'wget -q -O - http://127.0.0.1/catalogo | grep -q "<div id=\"root\"></div>"' || exit 1
step api_route "GET /api/v1/salud mantiene el prefijo y atraviesa NGINX" \
  dc exec -T frontend sh -ec 'wget -q -O - http://127.0.0.1/api/v1/salud | grep -q "NexoCommerce v1"' || exit 1
step database_backed_api "endpoint de categorías consulta PostgreSQL por el proxy" \
  dc exec -T frontend wget -q -O /dev/null http://127.0.0.1/api/v1/categorias || exit 1

step multimedia_persistence "marca de multimedia escrita en el volumen persistente" \
  dc exec -T backend sh -ec 'printf validation > /app/storage/app/multimedia/.coolify-validation-marker' || exit 1
step postgres_persistence "marca de prueba preparada en PostgreSQL aislado" \
  database_query_is_one "SELECT count(*) FROM public.coolify_validation_marker WHERE id=1" || exit 1

step app_start "reinicio controlado para validar volúmenes nombrados" dc up -d --force-recreate database backend || exit 1
step postgres_start "PostgreSQL healthy después de recrear el contenedor" wait_healthy database || exit 1
step healthchecks "backend healthy después de recrear el contenedor" wait_healthy backend || exit 1
step api_route_after_recreate "NGINX vuelve a resolver backend por DNS Docker tras recrearlo" \
  dc exec -T frontend sh -ec 'wget -q -O - http://127.0.0.1/api/v1/salud | grep -q "NexoCommerce v1"' || exit 1
step postgres_persistence "datos PostgreSQL conservados tras recrear el contenedor" \
  database_query_is_one "SELECT count(*) FROM public.coolify_validation_marker WHERE id=1" || exit 1
step multimedia_persistence "archivos multimedia conservados tras recrear Laravel" \
  dc exec -T backend test -f /app/storage/app/multimedia/.coolify-validation-marker || exit 1

step no_published_ports "ningún contenedor de validación publica puertos al host" no_container_ports_published || exit 1
exit 0
