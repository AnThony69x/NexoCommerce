# Validación de la infraestructura Coolify

Estado actual: el usuario reportó la validación funcional local exitosa en Debian 13.8, Docker Engine 29.10.1 y Compose 5.8.1: **27 PASS, 0 FAIL, 0 SKIP** para el proyecto aislado `nexocommerce-validation-20261203223933-1594253`. El cleanup confirmó que eliminó únicamente ese proyecto y sus volúmenes. Este resultado valida el flujo Docker local del script; no valida el despliegue real desde Coolify ni Tailscale Serve/HTTPS/ACL/acceso de clientes, que siguen pendientes.

## Última ejecución real recibida desde Debian

| Resultado | Estado | Evidencia |
| --- | --- | --- |
| Sistema | PASS | Debian 13.8; Docker Engine 29.10.1; Docker Compose 5.8.1. |
| Proyecto aislado | PASS | `nexocommerce-validation-20261203223933-1594253`. |
| Pruebas | PASS | 27 PASS, 0 FAIL, 0 SKIP; listado completo debajo. |
| Cleanup | PASS | Se eliminaron exclusivamente el proyecto de validación y sus volúmenes. |
| Coolify real | PENDING | No se desplegó el Compose de producción desde la UI de Coolify. |
| Tailscale Serve, HTTPS, ACL y cliente autorizado | PENDING | No se registró/probó ningún nodo real en esta validación. |

```text
docker_context, docker_engine, required_files, secret_scan,
test_environment, project_isolation, compose_syntax, compose_contexts,
image_builds, postgres_start, initial_migrations, repeat_migrations,
database_roles, backup_restore, restore_roles, app_start, healthchecks,
endpoint_up, frontend_http, spa_route, api_route,
api_route_after_recreate, database_backed_api, multimedia_persistence,
postgres_persistence, no_published_ports, cleanup
```

Este es el estado vigente y sustituye, para el mismo flujo de validación local, los fallos históricos registrados abajo. Las pruebas manuales de integración con Coolify y el tailnet no forman parte de los 27 PASS.

## Primera ejecución real recibida desde Debian (historial)

| Prueba | Estado reportado | Evidencia |
| --- | --- | --- |
| `docker_context` | PASS | Docker context accesible en Debian. |
| `docker_engine` | PASS | Docker Engine 29.10.1 y Compose 5.8.1 disponibles. |
| `required_files` | PASS | Archivos requeridos presentes. |
| `secret_scan` | PASS | Escaneo del script completado. |
| `test_environment` | PASS | Variables de prueba generadas temporalmente. |
| `project_isolation` | PASS | Nombre del proyecto de validación estaba libre. |
| `compose_syntax` | FAIL | `service frontend declares mutually exclusive network_mode and networks: invalid compose project`. |
| Pruebas posteriores | SKIP | No se iniciaron recursos de prueba. |

**Causa:** el Compose de producción define `frontend.network_mode: service:tailscale`; el overlay anterior asignaba `network_mode: null`, que no elimina de forma explícita la propiedad heredada en el merge. A la vez agregaba `networks: [app]`, por lo que el modelo resultante contenía ambas propiedades incompatibles.

**Corrección aplicada:** el overlay usa `network_mode: !reset null` para retirar la propiedad heredada, y conecta frontend a `app`. El servicio `tailscale` de prueba queda convertido en un stub Alpine sin red (`network_mode: none`), environment, volúmenes ni opciones sensibles heredadas. Su entrypoint, comando, healthcheck y política de reinicio se reemplazan de forma explícita. Docker documenta `!reset null` y `!reset []` para retirar atributos al combinar Compose files ([Merge Compose files](https://docs.docker.com/reference/compose-file/merge/)); también documenta que `network_mode` y `networks` no pueden coexistir en el mismo servicio ([container specification](https://docs.docker.com/reference/compose-file/container-spec/)).

La nueva comprobación `compose_contexts` valida el modelo normalizado: elimina `network_mode` del frontend, mantiene su conexión a `app`, confirma que DB solo está en `data` interna y verifica que Alpine no conserva secretos, montajes, capacidades, healthchecks ni comandos de Tailscale. Esta comprobación depende de `docker compose config --format json` y está **PENDING** hasta ejecutarla en Debian.

No se cambiaron `docker-compose.coolify.yml` ni los despliegues de producción. Tras esta corrección: `compose_syntax`, `compose_contexts`, builds, PostgreSQL, migraciones, endpoints, persistencia y cleanup quedan **PENDING** de una repetición real. El informe no asume que el fallo quedó funcionalmente resuelto hasta observar PASS en Debian.

## Segunda ejecución real recibida desde Debian (historial)

Commit probado: `c5db2af42043b38f4310c85613a7d36ffc611d66`.

| Prueba | Estado reportado | Evidencia |
| --- | --- | --- |
| `docker_context` | PASS | Contexto Docker de Debian accesible. |
| `docker_engine` | PASS | Docker Engine 29.10.1 y Compose 5.8.1. |
| `required_files` | PASS | Archivos presentes. |
| `secret_scan` | PASS | Sin hallazgos reportados. |
| `test_environment` | PASS | Entorno temporal preparado. |
| `project_isolation` | PASS | Proyecto de validación libre. |
| `compose_syntax` | PASS | El error anterior de `network_mode`/`networks` ya no ocurre. |
| `compose_contexts` | FAIL | Python lanzó `KeyError: 'migrate'` al buscar `services['migrate']`. |
| Pruebas posteriores | SKIP | No se iniciaron recursos. |

La causa es que `migrate` pertenece al perfil `maintenance`. `docker compose config` sin perfiles activos representa solo los servicios habilitados por defecto; el JSON resultante no incluye el servicio one-shot. La corrección activa `--profile maintenance` únicamente para `config --quiet` y `config --format json`. No cambia el Compose de producción ni ejecuta migraciones. El perfil sigue declarado y la migración continúa siendo una operación explícita. Docker documenta el filtrado de servicios por perfiles y el flag `--profile` ([Using profiles](https://docs.docker.com/compose/how-tos/profiles/)).

El validador Python ahora comprueba que exista el mapa `services` y enumera los servicios faltantes y presentes con un error controlado; también comprueba que `migrate` siga asociado a `maintenance` y que sus contextos Dockerfile sean correctos. Esta revisión local no tiene Engine Docker accesible: el preflight funcional y Compose normalizado siguen **PENDING** hasta volver a ejecutar el commit corregido en Debian. No se ha declarado exitoso ningún build, migración o smoke test.

## Resultados obtenidos en la sesión previa de Codex (historial)

| Prueba | Estado | Evidencia |
| --- | --- | --- |
| Rama y estado previo | PASS | `feature/coolify-infrastructure`; el cambio preexistente `backend/.env.example` sigue intacto. |
| `docker context ls` | FAIL local / SKIP script | El comando termina con `Failed to obtain podman configuration: set sticky bit on: chmod /run/user/1000/libpod: read-only file system`. |
| `docker context show` | FAIL local / SKIP script | Mismo error del wrapper Podman; no se modificó `DOCKER_HOST` ni `DOCKER_CONTEXT`. |
| `docker info` | FAIL local / SKIP script | Mismo error; no hay evidencia de Docker Engine accesible desde esta sesión. |
| `docker --version`, `docker compose version` | FAIL local / SKIP script | Mismo error del wrapper. |
| Ejecución de `scripts/validate-coolify.sh` | PASS como control de preflight; funcionales SKIP | `required_files=PASS`, contexto/engine=SKIP; ninguna imagen, red, volumen o contenedor fue creado. Salida 0 para permitir preflight en entorno sin Docker. Proyecto propuesto: nombre único `nexocommerce-validation-<fecha>-<pid>`. |
| `bash -n scripts/validate-coolify.sh` | PASS | Sintaxis Bash válida. |
| Sintaxis del bloque Python `compose_contexts` | PASS | Compilado con Python 3 sin ejecutar Docker Compose. |
| Diagnóstico de servicios ausentes | PASS sintético | Un modelo JSON vacío produjo un mensaje controlado con lista de servicios faltantes; no produjo `KeyError`. No sustituye `docker compose config`. |
| Modelo JSON sintético con `maintenance` | PASS sintético | La lógica del validador aceptó un modelo representativo con `migrate` y el perfil; no es evidencia del merge real de Compose. |
| `sh -n database/docker-init/10-create-app-role.sh` | PASS | Sintaxis POSIX shell válida. |
| JSON de Tailscale Serve | PASS estático | `python3 -m json.tool tailscale/serve/serve.json`; JSON correcto, HTTPS 443, upstream localhost:80, Funnel false. No es prueba de parseo/runtime de una imagen Tailscale. |
| `git diff --check` | PASS | Sin whitespace errors en cambios tracked; los archivos nuevos se revisaron por parser/sintaxis disponibles. |
| Compose `--profile maintenance config --quiet` y JSON normalizado | PENDING | No existe Compose Docker funcional en este entorno; el script lo correrá en el host/runner con Engine. El perfil solo se activa para inspeccionar/configurar el modelo, no para iniciar migraciones. |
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
