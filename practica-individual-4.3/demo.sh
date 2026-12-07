#!/bin/sh
set -eu
umask 077

cd "$(dirname "$0")"
export LAB_DB_PASSWORD="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"

compose() {
    docker compose -p is80343 -f compose.yml "$@"
}

if [ -n "$(compose ps -aq)" ]; then
    echo 'El proyecto is80343 ya contiene contenedores. Usa un laboratorio libre.' >&2
    exit 1
fi
trap 'compose down -v >&2' EXIT

echo 'CONFIG|docker compose -p is80343 -f compose.yml config --quiet'
compose config --quiet
echo 'START|docker compose -p is80343 -f compose.yml up -d --build'
compose up -d --build >&2

echo 'CONFIG|docker compose exec -T proxy nginx -t'
compose exec -T proxy nginx -t 2>&1

limit=30
until compose exec -T cliente curl -fsS --max-time 3 http://proxy:8080/api/health >/dev/null 2>&1; do
    limit=$((limit - 1))
    [ "$limit" -gt 0 ] || { echo 'El proxy no quedó operativo' >&2; exit 1; }
    sleep 1
done

for service in cliente proxy backend postgres archivos; do
    docker inspect --format '{{.Name}} {{range $net,$info := .NetworkSettings.Networks}}{{$net}}={{$info.IPAddress}} {{end}}' "$(compose ps -q "$service")"
done
docker inspect --format 'PUBLICADOS|proxy|{{json .HostConfig.PortBindings}}' "$(compose ps -q proxy)"
docker inspect --format 'PUBLICADOS|postgres|{{json .HostConfig.PortBindings}}' "$(compose ps -q postgres)"

echo 'PERMITIDO|cliente → proxy|curl -i http://proxy:8080/api/health'
compose exec -T cliente curl -fsSi http://proxy:8080/api/health
printf '\n'
echo 'PERMITIDO|proxy → backend|wget -S -O - http://backend:8000/api/health'
compose exec -T proxy wget -S -O - http://backend:8000/api/health 2>&1
printf '\n'
echo 'PERMITIDO|backend → PostgreSQL|curl -i http://proxy:8080/api/ready'
compose exec -T cliente curl -fsSi http://proxy:8080/api/ready
printf '\n'
echo "PERMITIDO|backend → archivos|php -r 'echo file_get_contents(\"http://archivos/ping.txt\");'"
compose exec -T backend php -r '$c = file_get_contents("http://archivos/ping.txt"); if ($c !== "archivo de prueba del servidor interno\n") { exit(1); } echo $c;'

db_ip="$(docker inspect --format '{{(index .NetworkSettings.Networks "is80343_datos").IPAddress}}' "$(compose ps -q postgres)")"
backend_ip="$(docker inspect --format '{{(index .NetworkSettings.Networks "is80343_api").IPAddress}}' "$(compose ps -q backend)")"
blocked() {
    url="$1"
    echo "RESTRICCION|cliente|curl --connect-timeout 2 --max-time 3 $url"
    status=0
    metrics="$(compose exec -T cliente curl -sS --connect-timeout 2 --max-time 3 -o /dev/null \
        -w 'time_connect=%{time_connect} remote_ip=%{remote_ip}\n' "$url" </dev/null)" || status=$?
    printf 'exit=%s %s\n' "$status" "$metrics"
    case "$status:$metrics" in
        7:time_connect=0.000000\ remote_ip=|28:time_connect=0.000000\ remote_ip=) ;;
        *) echo 'La restricción no quedó demostrada' >&2; exit 1 ;;
    esac
}
blocked "telnet://$db_ip:5432"
blocked "http://$backend_ip:8000/api/health"
echo 'RESULTADO|Comprobaciones completadas'
