# Validación de la infraestructura Coolify

Estado de esta revisión: el script fue creado y ejecutado en el entorno local; las pruebas funcionales Docker quedaron SKIP porque el binario disponible opera como wrapper de Podman/libpod no accesible. No se confundió eso con el servidor Debian, no se cambió el contexto local y no se tocó el homelab.

## Resultados obtenidos en esta sesión

| Prueba | Estado | Evidencia |
| --- | --- | --- |
| Rama y estado previo | PASS | `feature/coolify-infrastructure`; el cambio preexistente `backend/.env.example` sigue intacto. |
| `docker context ls` | FAIL local / SKIP script | El comando termina con `Failed to obtain podman configuration: set sticky bit on: chmod /run/user/1000/libpod: read-only file system`. |
| `docker context show` | FAIL local / SKIP script | Mismo error del wrapper Podman; no se modificó `DOCKER_HOST` ni `DOCKER_CONTEXT`. |
| `docker info` | FAIL local / SKIP script | Mismo error; no hay evidencia de Docker Engine accesible desde esta sesión. |
| `docker --version`, `docker compose version` | FAIL local / SKIP script | Mismo error del wrapper. |
| Ejecución de `scripts/validate-coolify.sh` | PASS como control de preflight; funcionales SKIP | `required_files=PASS`, contexto/engine=SKIP; ninguna imagen, red, volumen o contenedor fue creado. Salida 0 para permitir preflight en entorno sin Docker. Proyecto propuesto: nombre único `nexocommerce-validation-<fecha>-<pid>`. |
| `bash -n scripts/validate-coolify.sh` | PASS | Sintaxis Bash válida. |
| `sh -n database/docker-init/10-create-app-role.sh` | PASS | Sintaxis POSIX shell válida. |
| JSON de Tailscale Serve | PASS estático | `python3 -m json.tool tailscale/serve/serve.json`; JSON correcto, HTTPS 443, upstream localhost:80, Funnel false. No es prueba de parseo/runtime de una imagen Tailscale. |
| `git diff --check` | PASS | Sin whitespace errors en cambios tracked; los archivos nuevos se revisaron por parser/sintaxis disponibles. |
| Compose `config --quiet` | PENDING | No existe Compose Docker funcional en este entorno; el script lo correrá en el host/runner con Engine. |
| Contextos Dockerfiles y builds | PENDING | No se compiló Laravel ni frontend porque no hay Engine accesible y `php`, Composer, Node/npm no están disponibles en PATH local. |
| Migraciones iniciales y repetidas | PENDING | No se inició PostgreSQL. El script usa exclusivamente la DB aislada `nexocommerce_validation` del proyecto de prueba. |
| Roles, permisos y secuencias | PENDING | Las consultas comprueban runtime no-superuser, grupo `nexo_app`, permisos de tabla y secuencia y ausencia de acceso a `auditoria_control`. Falta ejecución real. |
| Dump/restore y permisos restaurados | PENDING | Script crea segunda DB solo en el mismo proyecto de validación, restaura y verifica membership/ownership y que migrate no tenga trabajo pendiente. |
| `/up`, frontend, SPA y `/api/v1` | PENDING | Script comprueba `/up`, `/healthz`, `/catalogo`, `/api/v1/salud` y `/api/v1/categorias` via NGINX al arrancar los servicios. |
| Persistencia PostgreSQL y multimedia | PENDING | Script crea un marcador DB y un archivo y fuerza recreación de contenedores antes de comprobarlos. |
| Puertos host y cleanup | PENDING | Script inspecciona `HostPort` de cada contenedor y elimina solo recursos etiquetados con su nombre de proyecto único. No ejecuta limpiezas globales. |
| TLS/Serve real y acceso Tailscale | PENDING, manual | El script sustituye Tailscale por Alpine y no requiere ni usa auth key real. No registra un dispositivo. |
| Workflow GitHub Actions | PENDING | Workflow independiente creado, no se ejecutó desde esta sesión. |

## Ejecutar en el homelab Debian

Conectar por SSH al host, entrar al checkout del branch y correr:

```bash
git switch feature/coolify-infrastructure
git pull --ff-only origin feature/coolify-infrastructure
bash scripts/validate-coolify.sh
```

El checkout debe estar en la rama actualizada de validación antes de los comandos. Si el branch aún no existe en el remoto, publicarlo requiere autorización del usuario; no hacer push desde esta fase. Alternativamente copiar/aplicar el diff aprobado al host. Ejecutar como `operador`, con acceso Docker que el servidor ya tiene, Python 3 y OpenSSL. No hace falta configurar una variable de entorno ni proporcionar secretos: el script genera contraseñas aleatorias y APP_KEY temporales en un directorio `/tmp` con permisos `0600`; no emplea `TS_AUTHKEY` real ni inicia Tailscale. Se puede cambiar el nombre con `VALIDATION_PROJECT`, que debe ser único y no existir ya. Los builds requieren acceso a registries y espacio temporal.

El nombre por defecto es `nexocommerce-validation-<fecha>-<pid>`. Antes de crear servicios comprueba que ese nombre no tenga contenedores, redes o volúmenes etiquetados. Crea solo PostgreSQL de prueba, construye backend/frontend, corre migraciones y smoke checks. Al salir, un trap ejecuta `docker compose -p <nombre-aislado> ... down --volumes --remove-orphans` para ese proyecto exacto. No llama `docker system prune`, no toca Podman ni consulta/escribe en el proyecto Coolify. Si se interrumpe con SIGKILL/caída del host antes del trap, listar los recursos con label `com.docker.compose.project=<nombre-impreso>` y limpiar manualmente solo tras confirmar el label y el proyecto de validación.

## Alcance exacto del script

1. Inspecciona `docker context ls`, `docker context show`, `docker info` y versión de Compose sin modificar variables de Docker. Si falta Engine, registra SKIP y sale sin crear recursos.
2. Valida archivos/contextos/Compose, compila ambos Dockerfiles y arranca PostgreSQL aislado.
3. Ejecuta migraciones iniciales y repetidas; otorga `CONNECT` y membership de `nexo_app`; verifica atributos del rol runtime, ownership de schema/tabla por `nexo_admin`, permisos de tabla/secuencia y exclusiones.
4. Crea un dump y lo restaura en una segunda base temporal, verifica acceso tras restaurar y ejecuta `migrate` no-op allí.
5. Inicia Laravel, NGINX y Alpine como sustituto de namespace de Tailscale; prueba healthchecks y endpoints a través de NGINX, antes y después de recrear backend para confirmar la nueva resolución DNS dinámica.
6. Recrea contenedores DB/backend para probar persistencia; inspecciona ausencia de publicaciones host y limpia el proyecto aislado.

No reemplaza la prueba de usuario/TLS real, una subida de archivo con autenticación ni una revisión de ACL de Tailscale. La validación funcional debe concluir PASS en Debian o en GitHub Actions antes de declarar la infraestructura lista para producción.

## Workflow independiente

`.github/workflows/coolify-infrastructure.yml` corre en push a `feature/coolify-infrastructure`, en PR a `main` y manualmente. El job de frontend instala con `npm ci`, corre lint/test/build. El job Docker usa GitHub-hosted `ubuntu-latest` y el script aislado; no necesita secrets, no usa runner self-hosted, no registra nodo Tailscale, no despliega y no cambia `backend-ci.yml`. GitHub Actions proporciona un Engine Docker que esta sesión local no proporciona.

## Comprobaciones manuales requeridas luego de un PASS

- Ejecutar las migraciones controladas en Coolify, tras verificar proyecto y backup; no ejecutar `migrate:fresh`.
- Confirmar no hay dominios, labels Traefik ni puertos HostPort en los servicios de NexoCommerce; verificar PostgreSQL solo en red `data`.
- Desde un cliente Tailscale autorizado probar HTTPS, `/up`, `/api/v1/salud`, ruta SPA, OAuth si se habilita y lectura/carga autenticada de multimedia.
- Subir un archivo de prueba, redeployar y descargarlo de nuevo para comprobar el volumen multimedia productivo.
- Probar respaldo/restauración en DB separada antes de usar el procedimiento sobre datos reales.
