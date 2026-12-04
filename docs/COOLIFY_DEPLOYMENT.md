# Despliegue de NexoCommerce en Coolify

Esta es una alternativa independiente en `docker-compose.coolify.yml`. No reemplaza los Compose, Dockerfiles ni workflows distribuidos originales.

## Arquitectura

```mermaid
flowchart LR
  Client[Dispositivo en tailnet] -->|HTTPS privado 443| TS[Tailscale Serve]
  TS -->|127.0.0.1:80, namespace compartido| FE[React + NGINX]
  FE -->|/api/* por DNS Docker| BE[Laravel, una instancia]
  BE -->|red privada data| DB[(PostgreSQL 17)]
  BE --> Media[(Volumen multimedia)]
  TS --> State[(Estado Tailscale persistente)]
```

Tailscale usa userspace y comparte namespace de red con el frontend. Serve reenvía HTTPS a NGINX en `127.0.0.1:80`. NGINX conserva `/api/v1` y reenvía `/api/` por DNS Docker a `backend:8000`, reconsultando el DNS embebido cada 10 segundos para recuperarse si Coolify reemplaza el contenedor Laravel; el frontend también aplica `try_files` para navegación SPA. Los archivos públicos usan `MULTIMEDIA_PUBLIC_BASE_URL` bajo el mismo origen. No se configura Tailscale Funnel, TUN, rutas anunciadas ni exit node. El estado se conserva en `nexocommerce-tailscale-state`.

Compose no declara `ports`, dominios ni labels Traefik. PostgreSQL solo participa en `data`, una red `internal`; el backend/media también usan volúmenes persistentes. La red `app` es privada. No hay balanceador dedicado: el NGINX que sirve los estáticos también proxifica la API.

La UI usa tokens Sanctum Bearer; el cliente no usa cookies SPA cross-site en los flujos revisados. CORS permite el origen configurado y `supports_credentials` permanece desactivado. Las sesiones Laravel quedan en archivos, con cookie segura y `SameSite=Lax`. NGINX envía `X-Forwarded-Host` y `X-Forwarded-Proto`; Laravel actualmente no configura `TrustProxies`, por lo que no acepta esos valores para reconstruir el esquema/IP. Se mantienen URLs explícitas y no se modifica código original ni se confía indiscriminadamente en proxies. Si una función futura necesita interpretar estos encabezados, primero habría que revisar y autorizar un cambio de middleware con lista de proxies limitada.

El modo userspace, `TS_STATE_DIR`, `TS_SERVE_CONFIG`, la sustitución `${TS_CERT_DOMAIN}` y el montaje del directorio de Serve siguen el patrón documentado oficialmente por Tailscale ([Docker parameters](https://tailscale.com/docs/features/containers/docker/docker-params), [userspace networking](https://tailscale.com/docs/concepts/userspace-networking), [Docker/Serve guide](https://tailscale.com/blog/docker-tailscale-guide)). No se validó un certificado real porque esta prueba no registra dispositivos Tailscale.

## Requisitos previos

- Coolify conectado al repositorio `AnThony69x/NexoCommerce` con permiso para leer la rama `feature/coolify-infrastructure`.
- Docker Compose gestionado por Coolify.
- MagicDNS y HTTPS Certificates habilitados en el tailnet. El certificado puede ser públicamente visible en los registros, pero el servicio sigue sujeto a ACL/grants privados de Tailscale.
- Secretos únicos, guardados en el panel de Coolify.

## Crear la aplicación en Coolify

Crear una aplicación nueva conectada a GitHub y definir:

| Campo | Valor para validación inicial |
| --- | --- |
| Repository | `AnThony69x/NexoCommerce` |
| Branch | `feature/coolify-infrastructure` |
| Build Pack | Docker Compose |
| Base Directory | `/` |
| Compose File | `/docker-compose.coolify.yml` |
| Domains / proxy rule | Vacío para todos los servicios |
| Published ports | Ninguno |
| Traefik labels | Ninguno |
| Auto deploy | Desactivado hasta concluir la prueba manual |

No selecciones el Compose original de `backend/`. Aunque el Dockerfile frontend declara `EXPOSE 80` como metadato, no crees un dominio ni publicación para él: Tailscale Serve es la única entrada. Tras guardar, inspecciona que Coolify no haya generado labels `traefik.*` ni configuración de dominio. Verifica desde `docker ps`/`docker inspect` que ningún contenedor tenga `HostPort` publicado (se exceptúan otros proyectos que no pertenecen a esta aplicación).

El Dockerfile Laravel usa el contexto `./backend`; el frontend usa `./frontend-web`. Ambos contextos se calculan desde `/` y conservan los Dockerfiles distribuidos existentes.

## Variables de entorno

Usa `.env.coolify.example` solo como referencia. No lo cargues como archivo real ni guardes secretos en Git. Completa las variables de Compose en Coolify:

| Variable | Tipo | Valor / uso |
| --- | --- | --- |
| `APP_KEY` | runtime secreto | Generar con `cd backend && php artisan key:generate --show`; conservarla entre despliegues. Usada por backend y `migrate`. |
| `APP_URL` | runtime | `https://nexocommerce.tail461c3e.ts.net` si ese es el nombre real registrado. |
| `MULTIMEDIA_PUBLIC_BASE_URL` | runtime | `https://nexocommerce.tail461c3e.ts.net/api/v1/multimedia/publico`. |
| `DB_DATABASE` | runtime | `nexocommerce` por defecto. |
| `DB_ADMIN_USERNAME` | runtime | `nexo_admin` por defecto; cuenta de migración/mantenimiento. |
| `DB_ADMIN_PASSWORD` | runtime secreto | Contraseña aleatoria exclusiva del administrador PostgreSQL. |
| `DB_APP_PASSWORD` | runtime secreto | Contraseña distinta para `nexo_backend`. |
| `TS_AUTHKEY` | runtime secreto | Clave no efímera para el nodo dedicado. |
| `TAILSCALE_HOSTNAME` | runtime | `nexocommerce`. |
| `TAILSCALE_IMAGE` | runtime/opcional | `tailscale/tailscale:stable`; se recomienda fijar una versión revisada para despliegues controlados. |
| `VITE_API_URL` | build | `/api/v1`; público en el bundle, nunca poner secretos. |
| `CORS_ALLOWED_ORIGINS` | runtime/opcional | Por defecto `APP_URL`; el frontend del mismo origen no requiere CORS. |
| `MULTIMEDIA_DISK` | runtime | `local`. SFTP sigue disponible al elegir `sftp` y configurar sus valores. |
| `MULTIMEDIA_SFTP_HOST`, `MULTIMEDIA_SFTP_PORT`, `MULTIMEDIA_SFTP_USER`, `MULTIMEDIA_SFTP_KEY`, `MULTIMEDIA_SFTP_HOST_FINGERPRINT`, `MULTIMEDIA_SFTP_ROOT`, `MULTIMEDIA_SFTP_TIMEOUT` | runtime/condicional | Solo para despliegues que seleccionen SFTP; clave como secreto multilínea. |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SCHEME`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | runtime | `log` no entrega correo; configurar SMTP si se usa verificación por email. Contraseña secreta. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | runtime/condicional | Solo si se habilita el flujo OAuth de Google; secreto solo en `GOOGLE_CLIENT_SECRET`. |
| `LOG_CHANNEL`, `LOG_LEVEL` | runtime/opcional | `stderr` y `warning` por defecto. |

Genera contraseñas, por ejemplo, con `openssl rand -base64 36`, en una terminal privada. No las copies a logs. Las únicas variables build-time son `VITE_API_URL`; el resto son runtime. No hay claves `VITE_*` secretas.

## Tailscale y HTTPS

1. En la consola Tailscale, verifica MagicDNS y HTTPS Certificates.
2. Crea una auth key no efímera para un nodo de larga duración, según la política ACL existente.
3. Pega la clave directamente en el secreto `TS_AUTHKEY` de Coolify. No la pongas en `.env.coolify.example`, Git ni argumentos de línea de comandos.
4. Conserva el volumen `nexocommerce-tailscale-state`; no registres el mismo nodo con un estado vacío en cada redeploy.
5. No cambies Tailscale del host Debian. No actives Funnel, exit node ni rutas de subred.
6. Tras desplegar, confirma que Tailscale Serve está listo y abre `https://nexocommerce.tail461c3e.ts.net` desde un equipo autorizado del tailnet. Usa el nombre que aparezca realmente en Machines si Tailscale lo normaliza.
7. Limita TCP 443 por las ACL/grants del tailnet.

La configuración `tailscale/serve/serve.json` termina TLS en Serve y hace proxy a `127.0.0.1:80`, con `AllowFunnel=false`. Tailscale publica el nombre/certificado en su sistema HTTPS; eso no hace público el servicio.

## Primera migración y permisos PostgreSQL

PostgreSQL 17 se inicializa con el volumen persistente. El script exclusivo de Coolify crea `nexo_backend` como login sin privilegios administrativos solo si no existe. Repetir el init no cambia una contraseña preexistente y valida que el rol no tenga privilegios peligrosos. La imagen PostgreSQL crea `nexo_admin`; las migraciones usan esa cuenta y el backend siempre usa `nexo_backend`.

Después de inicializar el volumen, cambiar `DB_ADMIN_PASSWORD` o `DB_APP_PASSWORD` únicamente en Coolify no cambia las contraseñas dentro de PostgreSQL: la imagen y el init script no reescriben roles en volúmenes existentes. Conserva ambos valores. Para rotarlos, coordina el cambio del rol dentro de PostgreSQL y la variable correspondiente como una tarea separada, con consola segura y comprobación de conexión; no edites credenciales permanentes del backend para una migración.

Tras el primer despliegue, descubre el nombre de proyecto y la ruta Compose reales que generó Coolify; no adivines un UUID ni crees un proyecto nuevo:

```bash
docker compose ls --all
docker ps --filter label=com.docker.compose.service=backend \
  --format 'table {{.Names}}\t{{.Label "com.docker.compose.project"}}'
docker inspect <nombre-real-del-contenedor-backend> --format \
  'project={{index .Config.Labels "com.docker.compose.project"}} workdir={{index .Config.Labels "com.docker.compose.project.working_dir"}} files={{index .Config.Labels "com.docker.compose.project.config_files"}}'
```

Usa `project`, `workdir` y `files` descubiertos para ejecutar el servicio de migración en el proyecto existente. La shell del host debe tener las mismas variables administradas por Coolify disponibles, o se debe usar la consola/terminal de tarea que Coolify proporcione para esa aplicación:

```bash
cd <workdir-descubierto>
docker compose -p <project-descubierto> -f <compose-efectivo-descubierto> \
  --profile maintenance run --rm migrate
docker compose -p <project-descubierto> -f <compose-efectivo-descubierto> \
  exec -T database sh -lc \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
    -c "GRANT CONNECT ON DATABASE \"$POSTGRES_DB\" TO nexo_backend" \
    -c "GRANT nexo_app TO nexo_backend"'
```

Esto no cambia permanentemente las credenciales del backend ni las contraseñas PostgreSQL. Revisa la salida de cada comando. No ejecutes `migrate:fresh`, no borres tablas ni corras `database/instalar.sql` además de las migraciones. Las migraciones pendientes son las que Laravel aplica.

El propietario de esquemas/tablas es `nexo_admin` (el ejecutor de migraciones). Los scripts SQL crean roles de grupo `nexo_app`, `nexo_auditor` y otros roles de captura/control, y otorgan a `nexo_app` permisos explícitos de uso/lectura/escritura en esquemas de negocio y uso de secuencias. Se revoca el acceso del backend a auditorías protegidas. `nexo_backend` es miembro de `nexo_app`, no propietario. No se configuran `ALTER DEFAULT PRIVILEGES`: tras una migración que agregue objetos, hay que volver a aplicar el script de permisos de esquema con el propietario o verificar el grant requerido. La migración repetida y los grants de membresía son seguros de repetir.

Si se restaura en el mismo clúster, los roles son globales y continúan presentes; verifica membresía y permisos luego del restore. En un clúster/volumen vacío, inicializa un volumen nuevo, ejecuta la migración de la versión correspondiente en una base vacía aparte para recrear los roles globales, crea una base de destino vacía, restaura allí el dump conservando owners si los roles ya existen y comprueba los grants antes de apuntar `DB_DATABASE`. No pruebes la restauración sobre la base activa. `pg_dump` no incluye los archivos multimedia: respalda por separado el volumen `nexocommerce-multimedia`. La identidad Tailscale también requiere preservar su volumen.

## Validación post-despliegue y medios

- En Coolify, los servicios `database`, `backend`, `frontend`, `tailscale` deben estar healthy; `migrate` termina una vez y no queda como servicio continuo.
- Confirma `/up`, `/api/v1/salud` y una ruta SPA desde un equipo unido al tailnet.
- Confirma que la etiqueta Compose `com.docker.compose.project` coincide en los servicios, que no existen reglas `traefik.*` ni `HostPort`, y que la base solo se adjunta a la red privada `data`.
- Sube un archivo de prueba mediante el flujo autenticado, consulta/descarga la URL `/api/v1/multimedia/publico/...`, guarda su identificador, redeploya y vuelve a descargarlo. El volumen `nexocommerce-multimedia` debe permanecer intacto.
- No publiques el servicio ni agregues un dominio Coolify. La URL HTTPS privada es la URL de Tailscale Serve.

## Respaldo, actualizaciones y rollback

Ejemplo para dump en formato custom (almacenarlo cifrado y fuera del host):

```bash
docker compose -p <project-descubierto> -f <compose-efectivo-descubierto> \
  exec -T database sh -lc 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > nexocommerce-$(date +%F).dump
```

Probar restore en una base separada con `pg_restore --exit-on-error`; no usar `--clean` contra producción. Respaldar multimedia y guardar de forma protegida el estado Tailscale. Para actualizar, desplegar el commit y ejecutar el servicio `migrate` solo tras revisar las migraciones y tener backup. Rebuild de imágenes preserva volúmenes. Rollback de código no revierte el esquema automáticamente; mantener migraciones compatibles hacia atrás. No ejecutar `migrate:rollback` a ciegas porque varios `down()` son intencionalmente vacíos.

## CI/CD privado

El workflow nuevo `.github/workflows/coolify-infrastructure.yml` ejecuta checks frontend y una validación Compose aislada en runner GitHub-hosted; no despliega ni modifica el workflow anterior. Coolify/webhook privados no son alcanzables desde GitHub sin exponer un endpoint. Por ahora, usar deploy manual desde Coolify. Alternativa futura: workflow GitHub-hosted que se una temporalmente al tailnet con la acción oficial de Tailscale y solicite un deploy mediante un token de alcance mínimo por la red privada; requiere aprobación/configuración explícita y no está activado. No se configura runner autohospedado en producción ni webhook público.

## Errores frecuentes

| Síntoma | Revisión |
| --- | --- |
| `TS_AUTHKEY` requerida | Definirla como secreto runtime. |
| Serve no llega a ready | HTTPS Certificates, MagicDNS, ACL, logs del servicio y archivo Serve. |
| `/api` da 502 | `backend` healthy, migración completada, `GRANT nexo_app` aplicado y DNS de servicio. |
| Ruta SPA 404 | NGINX `try_files` y que el acceso llegue por Serve. |
| Imagen antigua/no disponible | `MULTIMEDIA_PUBLIC_BASE_URL`, `MULTIMEDIA_DISK=local` y volumen persistente. |
| OAuth Google falla | Credenciales, `GOOGLE_REDIRECT_URI` y rutas de callback existentes. |
| Correo no llega | `MAIL_MAILER=log` solo registra; configurar SMTP. |
