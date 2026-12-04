# Primer despliegue de NexoCommerce en Coolify v4.7.10

Esta guía describe el primer despliegue real de la alternativa Coolify. La validación Docker local en Debian ya obtuvo **27 PASS, 0 FAIL, 0 SKIP**; eso no valida todavía Coolify, Tailscale Serve, HTTPS, ACL ni acceso desde clientes del tailnet. Esas verificaciones aparecen al final y siguen pendientes.

Esta alternativa usa `docker-compose.coolify.yml` y no reemplaza los despliegues distribuidos, Compose ni workflows originales.

## Arquitectura y entrada

```mermaid
flowchart LR
  Client[Cliente autorizado del tailnet] -->|HTTPS privado :443| TS[Tailscale Serve]
  TS -->|127.0.0.1:80, namespace compartido| FE[React + NGINX]
  FE -->|/api/*; DNS Docker| BE[Laravel, una instancia]
  BE -->|red interna data| DB[(PostgreSQL 17)]
  BE --> Media[(Volumen multimedia)]
  TS --> State[(Estado Tailscale persistente)]
```

Serve termina TLS y proxifica a NGINX. NGINX sirve la SPA y mantiene el prefijo `/api/v1` hacia Laravel. PostgreSQL no publica puertos al host y solo se conecta a `data` (red Docker interna). Compose no declara dominios ni reglas Traefik. La URL prevista es `https://nexocommerce.tail461c3e.ts.net`; **todavía no está verificada desde un cliente real**.

El frontend usa el mismo origen para API y medios. La autenticación observada usa tokens Sanctum Bearer. Laravel no confía actualmente en `X-Forwarded-*`; no se modificó el middleware y las URLs públicas se configuran de forma explícita. Tailscale usa userspace y conserva la identidad bajo `/var/lib/tailscale` en un volumen Docker persistente.

## 1. Preparar Coolify v4.7.10

En Coolify, abre o crea un Project (por ejemplo `NexoCommerce`) y selecciona su Environment `production`. Añade una aplicación desde el repositorio Git:

| Campo mostrado en Coolify | Valor |
| --- | --- |
| Source | Repositorio GitHub `AnThony69x/NexoCommerce` (repositorio público; si la fuente está configurada como privada, usa la GitHub App/deploy key ya autorizada) |
| Branch | `feature/coolify-infrastructure` |
| Build Pack / Build strategy | `Docker Compose` / `Compose` |
| Server / Destination | El servidor Coolify `homelab-debian` |
| Base Directory | `/` |
| Docker Compose Location | `/docker-compose.coolify.yml` |
| Domains de todos los servicios | Vacíos |
| Published / Host ports | Ninguno |
| Auto Deploy / webhook | Desactivado para esta prueba |

En v4.7.10 la aplicación Compose desde Git se configura con la estrategia Compose; Coolify usa el Base Directory para resolver los contextos relativos. Mantén `/` para que `./backend`, `./frontend-web`, `./database` y `./tailscale` se resuelvan desde la raíz. Coolify documenta el flujo Git + Compose, sus campos de directorio/archivo y la forma en que procesa variables y el Compose desplegable ([guía Compose](https://coolify.io/docs/applications/builds/docker-compose), [variables de aplicación](https://coolify.io/docs/applications/configuration/environment-variables)).

No selecciones `backend/docker-compose.yml`. No añadas un dominio en Coolify ni labels `traefik.*`. `EXPOSE 80` del Dockerfile frontend es metadato de la imagen y no debe convertirse en publicación pública. Tras cargar la definición, revisa el Compose que Coolify muestra y confirma que no haya creado una ruta de proxy para `frontend`, `backend`, `database` o `tailscale`.

Mantén Auto Deploy desactivado: el workflow GitHub valida y no despliega; además, no se quiere exponer un webhook público para este host.

## 2. Generar credenciales

Ejecuta en una terminal privada del host o equipo de administración. No pegues la salida en logs ni Git. Cada contraseña se genera por separado:

```bash
printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32 | tr -d '\n')"
printf 'DB_ADMIN_PASSWORD=%s\n' "$(openssl rand -hex 32)"
printf 'DB_APP_PASSWORD=%s\n' "$(openssl rand -hex 32)"
```

El primer comando genera una clave Laravel con 32 bytes aleatorios codificados en Base64. Como alternativa, si el entorno tiene dependencias Composer instaladas, Laravel puede mostrarla con `(cd backend && php artisan key:generate --show)`. Conserva `APP_KEY` en las siguientes actualizaciones; cambiarla invalida datos cifrados de Laravel. Conserva también ambas contraseñas PostgreSQL: modificar una variable en Coolify no rota el rol dentro de un volumen ya inicializado.

## 3. Crear la clave de Tailscale

Hazlo inmediatamente antes del primer despliegue, después de verificar MagicDNS y activar HTTPS Certificates en el tailnet:

1. Abre la consola de administración Tailscale → **Keys** → **Generate auth key**.
2. Usa una clave de un solo uso (Reusable desactivado) y **Ephemeral desactivado**. Si el tailnet exige aprobación de dispositivos, marca Pre-approved. Aplica un tag solo si ya existe y las ACL/grants actuales autorizan ese tag.
3. Copia la clave `tskey-auth-...` directamente al secreto `TS_AUTHKEY` en Coolify. No la pongas en el repositorio, en argumentos de shell ni en esta guía.
4. Crea la clave justo antes de desplegar: las auth keys caducan según la expiración elegida. Una vez autenticado el nodo, la identidad se conserva en el volumen; los redeploys no deben registrar un nodo nuevo mientras ese volumen sobreviva.

Tailscale documenta las auth keys reutilizables/de un solo uso y las opciones ephemeral, pre-approved y tags en su [guía de auth keys](https://tailscale.com/docs/features/access-control/auth-keys). Para este servicio de larga duración no se quiere ephemeral. No actives Funnel, exit node, rutas anunciadas, `/dev/net/tun` ni capacidades adicionales. No cambies Tailscale instalado en Debian.

Al primer arranque real, el contenedor registrará el nodo independiente `nexocommerce`; esta tarea no lo ha registrado. La persistencia depende del volumen Compose lógico `nexocommerce-tailscale-state` montado en `/var/lib/tailscale`; Coolify/Docker puede prefijar el nombre físico con el proyecto. No elimines ese volumen en un redeploy o rollback.

## 4. Variables para Coolify

En la pantalla **Environment Variables** de esta aplicación, agrega este bloque y sustituye los marcadores antes del primer Deploy. Si el panel separa variables una por una, copia cada línea como nombre/valor. Marca credenciales como Secret y Runtime; `VITE_API_URL` es Build-time y no secreto.

```dotenv
APP_NAME=NexoCommerce
APP_KEY=base64:REPLACE_WITH_GENERATED_KEY
APP_URL=https://nexocommerce.tail461c3e.ts.net
CORS_ALLOWED_ORIGINS=https://nexocommerce.tail461c3e.ts.net
LOG_CHANNEL=stderr
LOG_LEVEL=warning

DB_DATABASE=nexocommerce
DB_ADMIN_USERNAME=nexo_admin
DB_ADMIN_PASSWORD=REPLACE_WITH_GENERATED_ADMIN_PASSWORD
DB_APP_PASSWORD=REPLACE_WITH_GENERATED_APPLICATION_PASSWORD

VITE_API_URL=/api/v1

TS_AUTHKEY=tskey-auth-REPLACE_WITH_NEW_AUTH_KEY
TAILSCALE_HOSTNAME=nexocommerce
TAILSCALE_IMAGE=tailscale/tailscale:stable

MULTIMEDIA_DISK=local
MULTIMEDIA_PUBLIC_BASE_URL=https://nexocommerce.tail461c3e.ts.net/api/v1/multimedia/publico
MULTIMEDIA_SFTP_HOST=
MULTIMEDIA_SFTP_PORT=22
MULTIMEDIA_SFTP_USER=
MULTIMEDIA_SFTP_KEY=
MULTIMEDIA_SFTP_HOST_FINGERPRINT=
MULTIMEDIA_SFTP_ROOT=/srv/nexocommerce
MULTIMEDIA_SFTP_TIMEOUT=10

MAIL_MAILER=log
MAIL_HOST=
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_SCHEME=smtp
MAIL_FROM_ADDRESS=noreply@example.invalid
MAIL_FROM_NAME=NexoCommerce

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
```

Solo `APP_KEY`, `DB_ADMIN_PASSWORD`, `DB_APP_PASSWORD` y `TS_AUTHKEY` son obligatorias con valor secreto para esta configuración inicial. `APP_URL` y `MULTIMEDIA_PUBLIC_BASE_URL` deben coincidir con el FQDN que aparezca realmente en Tailscale Machines. `CORS_ALLOWED_ORIGINS` toma por defecto `APP_URL`, pero se deja explícita para facilitar revisión. `MULTIMEDIA_DISK=local` usa el volumen persistente; las variables SFTP se conservan vacías. Google OAuth es opcional. `MAIL_MAILER=log` no entrega correo: configura un SMTP real si se requiere el flujo de verificación por email.

Las únicas variables de build son `VITE_API_URL=/api/v1` (se incluye en JavaScript público, nunca pongas secretos en `VITE_*`). `APP_KEY`, base de datos, Tailscale, SMTP, Google y SFTP se consumen en runtime. No es necesario introducir las variables fijadas directamente en Compose como `APP_DEBUG`, `APP_ENV`, `DB_HOST`, `DB_USERNAME`, `SESSION_SECURE_COOKIE` o `QUEUE_CONNECTION`.

Coolify detecta referencias `${VAR}` de Compose como variables de la aplicación; guarda los valores y vuelve a desplegar para aplicar cambios. Usa la vista de variables del recurso, no subas `.env.coolify.example` como `.env` real ([Coolify: variables Compose](https://coolify.io/docs/applications/configuration/environment-variables)).

## 5. Primer despliegue e inicialización de PostgreSQL

El orden es deliberado:

1. Guarda la configuración de fuente, rama, Compose y todas las variables. Revisa que los campos obligatorios ya no aparezcan vacíos.
2. Pulsa **Deploy** una vez. PostgreSQL creará el volumen y, si está vacío, inicializará `nexo_backend`. `database` debe quedar healthy. Backend y frontend pueden arrancar, pero la API no se considera lista hasta que se ejecuten las migraciones y se conceda la membresía de rol.
3. Tailscale intentará autenticarse y establecer Serve. En esta primera ejecución se creará el nodo; confirma los logs y el estado desde Tailscale. Si el nodo no autentica, no cambies ni borres el volumen de estado sin investigar el error.
4. Ejecuta las migraciones iniciales de la sección siguiente, en el proyecto Compose que Coolify ya creó. No ejecutes `migrate:fresh`, no borres volúmenes y no uses una base externa.
5. Solo después de que migraciones y grants terminen correctamente, verifica endpoints y prueba acceso desde un cliente del tailnet.

El servicio `migrate` conserva `profiles: [maintenance]`, por lo que no forma parte del arranque normal. La validación de Debian ya comprobó migración inicial y segunda ejecución en una base temporal; el primer uso con los contenedores de Coolify sigue pendiente.

## 6. Migraciones usando el proyecto real de Coolify

No inventes el nombre de proyecto, contenedor, ruta de Compose ni UUID. Obténlos del recurso y del despliegue actuales:

```bash
docker compose ls --all
docker ps --filter label=com.docker.compose.service=backend \
  --format 'table {{.Names}}\t{{.Label "com.docker.compose.project"}}'
```

Identifica el contenedor Laravel de esta aplicación en la lista (puede haber otros servicios llamados `backend`) y consulta sus labels:

```bash
docker inspect <contenedor-backend-real> --format \
  'project={{index .Config.Labels "com.docker.compose.project"}} workdir={{index .Config.Labels "com.docker.compose.project.working_dir"}} files={{index .Config.Labels "com.docker.compose.project.config_files"}}'
```

`project`, `working_dir` y `config_files` deben corresponder al recurso de NexoCommerce. En **Deployment Logs** de Coolify localiza el comando Compose que realizó el despliegue y toma de ahí la ruta `--env-file` y el archivo `-f` efectivo. Coolify puede generar su propio `.env` y un Compose desplegable en directorios internos; no uses el `.env` de otra app ni imprimas su contenido. Guarda los valores descubiertos en estas variables de shell (son rutas/nombre, no secretos):

```bash
PROJECT='<project del label com.docker.compose.project>'
PROJECT_DIR='<working_dir del label o --project-directory del log>'
ENV_FILE='<ruta exacta después de --env-file en el log>'
COMPOSE_FILE='<ruta exacta del Compose desplegable, según config_files/log>'

compose_nexo() {
  docker compose --project-name "$PROJECT" \
    --project-directory "$PROJECT_DIR" \
    --env-file "$ENV_FILE" \
    -f "$COMPOSE_FILE" \
    "$@"
}
```

Comprueba el modelo sin iniciarlo y ejecuta la tarea de migración explícita:

```bash
compose_nexo --profile maintenance config --quiet
compose_nexo ps
compose_nexo --profile maintenance run --rm migrate
```

`migrate` espera a que `database` esté healthy y conecta como `nexo_admin` con la contraseña administrativa de Coolify. La variable del backend sigue siendo `DB_USERNAME=nexo_backend` y no se modifica.

Después de que Laravel termine sin errores, concede `CONNECT` a la base y la membresía de `nexo_app` al login del backend, usando el contenedor PostgreSQL real del mismo proyecto:

```bash
compose_nexo exec -T database sh -lc \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
    -c "GRANT CONNECT ON DATABASE \"$POSTGRES_DB\" TO nexo_backend" \
    -c "GRANT nexo_app TO nexo_backend"'
```

Comprueba la concesión sin mostrar contraseñas:

```bash
compose_nexo exec -T database sh -lc \
  'psql -v ON_ERROR_STOP=1 -At -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
    -c "SELECT pg_has_role('\''nexo_backend'\'','\''nexo_app'\'','\''member'\'') AND has_database_privilege('\''nexo_backend'\'', current_database(), '\''CONNECT'\'');"'
```

La consulta debe devolver `t`. (Si la versión de `psql` o el shell no acepta el quoting del segundo comando, usa una sesión `psql` dentro del contenedor y ejecuta `SELECT pg_has_role('nexo_backend','nexo_app','member');` y `SELECT has_database_privilege('nexo_backend', current_database(), 'CONNECT');` sin sacar credenciales.)

Las migraciones crean los roles de grupo y propietarios; `nexo_admin` ejecuta DDL y conserva ownership. `nexo_backend` es el login restringido de runtime y miembro de `nexo_app`, no propietario ni superusuario. Los scripts restringen esquemas de auditoría. Repetir `migrate --force` y los grants es seguro para migraciones pendientes, pero revisa cambios de esquema y backup antes de cada actualización. No ejecutes `database/instalar.sql` junto a Laravel migrations.

## 7. Verificación en Coolify y acceso

En la vista de despliegue/runtime, comprueba `database`, `backend`, `frontend` y `tailscale` healthy. `migrate` debe terminar como tarea one-shot. En el host, usando el nombre de proyecto descubierto:

```bash
docker compose ls --all
docker ps --filter label=com.docker.compose.project="$PROJECT" \
  --format 'table {{.Names}}\t{{.Label "com.docker.compose.service"}}\t{{.Status}}'
```

Localiza el contenedor database de ese proyecto y confirma que no publica un `HostPort`:

```bash
docker inspect <contenedor-database-real> \
  --format '{{json .HostConfig.PortBindings}}'
```

Debe salir `null` o un mapa vacío. Comprueba además que la aplicación no tenga Domains en Coolify ni labels `traefik.*` y que PostgreSQL solo pertenezca a la red `data` interna. No añadas un mapeo `5432:5432`.

### Serve, certificado y ACL (pendiente de prueba física)

Encuentra el nombre del contenedor Tailscale por sus labels y el proyecto real; no supongas un nombre fijo:

```bash
docker ps --filter label=com.docker.compose.service=tailscale \
  --format 'table {{.Names}}\t{{.Label "com.docker.compose.project"}}\t{{.Status}}'
```

En el contenedor del proyecto NexoCommerce ejecuta:

```bash
docker exec <contenedor-tailscale-real> tailscale status
docker exec <contenedor-tailscale-real> tailscale serve status
docker exec <contenedor-tailscale-real> tailscale ip -4
```

Serve debe mostrar HTTPS en `:443` con proxy al NGINX local `127.0.0.1:80`; la URL debe usar el nombre realmente asignado en Machines. `AllowFunnel` está en `false`. Confirma en ACL/grants que solo los clientes/grupos autorizados puedan acceder al nodo/puerto TCP 443. Desde un dispositivo autorizado conectado al tailnet prueba:

```bash
curl -fsS https://nexocommerce.tail461c3e.ts.net/up
curl -fsS https://nexocommerce.tail461c3e.ts.net/api/v1/salud
curl -fsS https://nexocommerce.tail461c3e.ts.net/api/v1/categorias
```

Después navega a una ruta profunda SPA, prueba login/API según los flujos activados y sube/descarga un archivo multimedia con la autenticación normal. Para confirmar persistencia real, guarda el identificador del archivo, realiza un redeploy normal sin borrar volúmenes y vuelve a descargarlo. El volumen físico puede llevar el prefijo de proyecto de Coolify; conserva el que esté montado en `/app/storage/app/multimedia` y el que corresponda a `/var/lib/tailscale`.

MagicDNS, emisión TLS de Serve, ACL, respuesta desde cliente autorizado, inaccesibilidad desde clientes no autorizados y funcionamiento real con Coolify están **PENDING** hasta completar esas pruebas en los dispositivos/servicios reales. La validación local usó un stub Alpine y no registró un nodo.

## 8. Respaldo, actualizaciones y rollback

Guarda backups fuera del host y prueba restauración en una base separada. Ejemplo de dump, usando el helper `compose_nexo` anterior:

```bash
compose_nexo exec -T database sh -lc \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "nexocommerce-$(date +%F).dump"
```

`pg_dump` no incluye multimedia ni roles globales; respalda también el volumen multimedia y conserva las definiciones/roles PostgreSQL según la sección de restore de `docs/INFRASTRUCTURE_AUDIT.md`. Protege el volumen de identidad Tailscale. No uses `pg_restore --clean` en producción sin un plan/restauración aprobados.

Para actualizaciones, Coolify despliega la rama seleccionada tras un Deploy manual; revisa el diff y backup y ejecuta `migrate` explícitamente si corresponde. Rebuild normal conserva volúmenes. Un rollback de imágenes no revierte el esquema; usa migraciones compatibles hacia atrás y no ejecutes `migrate:rollback` a ciegas (varios `down()` son intencionalmente vacíos). Mantén Auto Deploy/webhooks apagados mientras el host siga privado.

## Errores frecuentes

| Síntoma | Revisión |
| --- | --- |
| Coolify muestra variable obligatoria vacía | Verifica el valor runtime requerido (`APP_KEY`, `APP_URL`, passwords, `TS_AUTHKEY`, `MULTIMEDIA_PUBLIC_BASE_URL`) y vuelve a guardar variables. |
| `database` reinicializa/credenciales no coinciden | Variables de contraseña no rotan roles en un volumen existente; coordina rotación con PostgreSQL. |
| `/api` da 502/500 | Comprueba migración, grants de `nexo_app`, backend healthy y DNS `backend`. |
| Tailscale no queda healthy | Revisa logs, clave/approval, MagicDNS, HTTPS Certificates, Serve JSON y el volumen de identidad. |
| Serve listo pero URL no funciona | Confirma FQDN de Machines, certificado, ACL TCP 443 y prueba desde cliente autorizado. |
| SPA 404 | Confirma que la solicitud llegó a NGINX y `try_files` está activo. |
| Imagen antigua/no disponible | Verifica `MULTIMEDIA_PUBLIC_BASE_URL`, `MULTIMEDIA_DISK=local` y volumen multimedia persistente. |
| Correo no llega | `MAIL_MAILER=log` solo escribe log; configura SMTP. |

## Fuentes de interfaz y Tailscale

Coolify documenta la aplicación Compose Git, el Base Directory, la ruta de Compose y las variables de aplicación en su [guía de Compose](https://coolify.io/docs/applications/builds/docker-compose). La creación de auth keys y opciones reusable/ephemeral/pre-approved/tags se describe en [Tailscale Auth Keys](https://tailscale.com/docs/features/access-control/auth-keys); la configuración de Serve/HTTPS está en [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) y [certificados HTTPS](https://tailscale.com/docs/how-to/set-up-https-certificates).
