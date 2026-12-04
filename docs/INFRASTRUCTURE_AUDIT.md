# Auditoría de infraestructura de NexoCommerce

## Alcance y evidencia revisada

Revisión de la raíz, Dockerfiles y Compose raíz/backend/demo, configuración y migraciones Laravel, configuración Vite y consumo Axios, almacenamiento multimedia, autenticación/CORS/Sanctum/sesiones, scripts SQL, workflow `backend-ci.yml` y documentación de Backend, Frontend, NGINX y servidor de archivos. Se preservó el cambio local preexistente en `backend/.env.example`.

## Arquitectura original observada

- El Compose raíz no define servicios.
- `backend/docker-compose.yml` construye el Dockerfile original y levanta `backend-1` y `backend-2`, publica 8001/8002 y comparte el volumen multimedia; describe un NGINX de balanceo externo.
- `backend/docker-compose.demo.yml` añade PostgreSQL 17 Alpine para una demostración.
- El backend Dockerfile es PHP 8.4 CLI con extensiones PostgreSQL y Composer sin dependencias dev. `backend/docker/entrypoint.sh` descubre paquetes y ejecuta `php artisan serve` en el puerto 8000. `/up` está definido en `bootstrap/app.php`.
- El workflow GitHub Actions usa PostgreSQL 17, instala el esquema SQL, crea roles restringidos y ejecuta suites. La configuración de CI apunta a PHP 8.5 mientras el Dockerfile de backend usa PHP 8.4: ambas versiones quedan sin alterar y la diferencia debe seguir vigilándose.
- `frontend-web` usa npm y `package-lock.json`, React/TypeScript, Vite y Axios. Axios utiliza `VITE_API_URL`; Vite tenía un proxy de desarrollo hardcodeado al hostname Tailscale/Funnel de un backend anterior.
- La API entrega `/api/v1`; autenticación cliente usa tokens Sanctum Bearer. CORS estaba limitado a orígenes locales, y Sanctum stateful no se usa para el token Bearer observado.

## Dependencias verificadas

- PostgreSQL es requerido: `backend/config/database.php` y las migraciones llaman scripts SQL específicos de PostgreSQL (`PL/pgSQL`, esquemas, funciones, roles, grants, triggers y secuencias). PostgreSQL 17 coincide con el Compose de demo y el workflow CI. No se encontraron dependencias exclusivas de Supabase ni instrucciones `CREATE EXTENSION` en los scripts SQL auditados.
- Los archivos multimedia locales se guardan mediante `Storage::disk('multimedia')` en `storage/app/multimedia`. El esquema conserva los metadatos en PostgreSQL. Hay adaptador SFTP y variables reales existentes; se conservan, pero el nuevo entorno usa por defecto almacenamiento local persistente.
- No se encontraron clases `ShouldQueue` ni scheduler registrado que justifiquen worker/scheduler independiente. Se configura `QUEUE_CONNECTION=sync` y no se agrega Redis.
- La aplicación envía correo con Laravel Mail para código de verificación. SMTP es opcional en la infraestructura, pero `MAIL_MAILER=log` no entrega correo; para operar ese flujo se necesita un proveedor SMTP.
- Google OAuth aparece en configuración y casos de uso; sus credenciales son opcionales para otros métodos de autenticación.
- Los scripts SQL de esquema base incluyen roles de negocio y privilegios. Los scripts no crean el login `nexo_backend`; la nueva inicialización lo crea sin privilegios de superusuario y la guía concede membresía `nexo_app` después de migrar.

## Arquitectura propuesta y cambios

La alternativa Coolify agrega un solo Laravel, frontend React estático tras NGINX, PostgreSQL 17, volumen multimedia y Tailscale Serve dedicado. El NGINX frontend también proxifica `/api/` y sirve SPA; no se añade balanceador dedicado. Tailscale comparte namespace de red con frontend y persiste estado, sin TUN/capabilities por usar userspace. La red PostgreSQL `data` es `internal`; no hay puertos host publicados.

## Componentes retirados solo del nuevo stack

- Segunda instancia de backend.
- NGINX de balanceo dedicado.
- PostgreSQL externo/Supabase como requisito del nuevo despliegue.
- Servidor de archivos SFTP externo como requisito; SFTP queda soportado para otros entornos.
- Dependencias de runtime separadas para frontend/API y dominios cruzados.

Los archivos y Compose distribuidos originales, CI y documentación de esos entornos no se eliminan.

## Decisiones, límites y riesgos

- Se conserva el Dockerfile/entrypoint Laravel original; la API usa PHP CLI `artisan serve`, suficiente para la estructura actual pero con menor capacidad de operación que PHP-FPM/Octane detrás de un servidor. No se cambia el runtime original para no alterar sus despliegues.
- Las migraciones usan SQL PostgreSQL propio y algunas operaciones de rol requieren privilegios administrativos. Se provee una tarea manual bajo profile `maintenance`; la guía exige ejecutar y revisar esa tarea antes de habilitar tráfico, luego otorgar `nexo_app` al rol de runtime.
- El servicio `database` inicializa el login de aplicación solo al crear un volumen vacío. Restaurar o importar una base requiere revisar/crear roles en destino; no se accede a bases externas desde este cambio.
- El deploy con Coolify requiere decidir cómo ejecutar el comando one-shot en la carpeta y proyecto Compose utilizados por Coolify. No se automatiza una migración en cada arranque.
- Serve necesita HTTPS habilitado en el tailnet. El nombre DNS/certificado se publica en los mecanismos públicos de certificados aunque el acceso al servicio continúe restringido por Tailscale ACL. Funnel queda explícitamente deshabilitado.
- No se registró el nodo real ni se probó la URL: requiere clave, autorización del tailnet y un dispositivo tailnet cliente.
- En un único host, los volúmenes locales sobreviven despliegues pero no una pérdida física del servidor; se requieren copias externas de base y multimedia.
- La configuración de UI/Tailscale/CORS no reemplaza la autorización de API: se conserva Sanctum y la lógica actual.

## Segunda revisión técnica para Coolify

- Se revisaron los contextos del Compose nuevo: backend y la tarea one-shot usan `./backend`; frontend usa `./frontend-web`. Sus Dockerfiles/lockfiles existen. Los `.dockerignore` excluyen `.env*`, vendor/node_modules, tests y artefactos locales del contexto de build.
- La interpolación de Compose exige APP_KEY, APP_URL, DB_ADMIN_PASSWORD, DB_APP_PASSWORD, MULTIMEDIA_PUBLIC_BASE_URL y TS_AUTHKEY. El `.env.coolify.example` usa placeholders, distingue VITE build-time de runtime y no contiene credenciales reales. La imagen frontend recibe únicamente `VITE_API_URL=/api/v1`.
- Compose no declara puertos del host ni labels de Traefik. `database` solo se conecta a `data` con `internal: true`; `backend` une `data` y `app`. `frontend` comparte namespace de red con `tailscale` en producción, no necesita resolver DNS de Docker; NGINX sí resuelve `backend` porque participa en la red `app` vía el namespace compartido de Tailscale. Coolify requiere que todos los dominios/rutas de proxy queden vacíos en la UI; el metadato `EXPOSE 80` del Dockerfile no publica el puerto por sí mismo.
- Tailscale userspace proporciona proxy de salida sin `/dev/net/tun`; el namespace compartido deja NGINX escuchando en loopback del namespace que Serve usa como upstream. El overlay local de validación sustituye Tailscale por Alpine y conecta frontend directamente a la red `app`, sin auth key ni nodo. Esta topología es coherente con el patrón documentado por Tailscale, pero espera validación dinámica en un runner con Docker y la prueba de tailnet real está pendiente.
- `serve.json` declara HTTPS 443, proxy a `http://127.0.0.1:80` y `AllowFunnel=false`. Usa sustitución `${TS_CERT_DOMAIN}`. La instancia oficial interpreta la configuración `TS_SERVE_CONFIG`; se monta el directorio completo para la vigilancia de cambios. No se dispone de una imagen oficial ejecutada aquí para certificar el parseo de versión en runtime.
- NGINX conserva el prefijo `/api/` porque `proxy_pass` no termina en `/`; configura Host y cabeceras X-Forwarded. Laravel no configura actualmente proxies confiables. Se decidió no cambiar bootstrap/middleware: URLs públicas están explícitas y el cliente usa Bearer. Laravel no debe confiar en X-Forwarded-* desde pares arbitrarios. La IP cliente no se considera verificada en esta configuración. Si una función necesita resolver esquema/IP detrás del proxy, requeriría revisar el CIDR/peer confiable y autorización para un cambio de código.
- NGINX Coolify utiliza el DNS embebido `127.0.0.11` con caché de 10 segundos y variable upstream `backend:8000`; eso permite resolver la IP nueva si Coolify recrea Laravel sin reconstruir frontend. La prueba de smoke comprueba `/api/v1/salud` después de forzar esa recreación.
- CORS tiene origen configurable y `supports_credentials=false`; Sanctum stateful está vacío y el frontend envía `Authorization: Bearer`. No se encontró uso de sesión de navegador cross-site. Se fija cookie `Secure` y `SameSite=Lax` en el Compose Coolify. La configuración OAuth Google existe y se mantiene mediante sus variables; no se modifica la callback ni su lógica.
- `MULTIMEDIA_DISK=local` usa la ruta `storage/app/multimedia` persistida por volumen. Las URLs se producen desde `MULTIMEDIA_PUBLIC_BASE_URL`; el endpoint público existente sirve archivos públicos y los privados siguen detrás de autenticación. SFTP no se borra ni se modifica.
- La inicialización Coolify de PostgreSQL crea `nexo_backend` una vez y valida atributos de seguridad si ya existe, sin rotar silenciosamente su password. No crea membresía automática porque `nexo_app` lo crean las migraciones. Después se corre el grant `CONNECT` y membresía desde la tarea con `nexo_admin`. El grupo `nexo_app` recibe permisos explícitos de los esquemas de negocio; tablas/secuencias de auditoría permanecen restringidas. No hay `ALTER DEFAULT PRIVILEGES` intencional: debe revisarse el grant cuando migren objetos nuevos. Roles son globales al clúster; restore de otro clúster debe recrearlos antes de preservar owners/ACL del dump.
- El script de validación ahora usa un proyecto único de nombre independiente, genera secretos solo en `/tmp` con permisos 0600, construye ambos Dockerfiles, migra solo una DB aislada, reejecuta migraciones, prueba dump/restore, endpoints, permisos y persistencia y limpia exclusivamente el proyecto creado. El overlay sustituye Tailscale, por lo que no registra dispositivos. El script evita limpiar si detecta que el nombre de proyecto ya existe.
- Se añadió `.github/workflows/coolify-infrastructure.yml` sin editar el workflow original. Usa runner GitHub-hosted, revisa lint/test/build frontend y ejecuta el script de smoke Compose; no publica webhook ni despliega. Un workflow futuro puede entrar al tailnet temporalmente, pero no se activó.

## Correcciones aplicadas tras la primera implementación

1. NGINX Coolify ahora reenvía explícitamente `X-Forwarded-Host`; HTTPS sigue indicado por la entrada privada de Serve.
2. Laravel Coolify fija `SESSION_SECURE_COOKIE=true` y `SESSION_SAME_SITE=lax`; no se alteró la configuración global del backend.
3. El init SQL Coolify evita recrear el rol de login y falla de forma explícita ante atributos incompatibles; no cambia credenciales existentes.
4. Se incorporó un overlay de validación local sin Tailscale real, proyecto Compose aislado y prueba de dump/restore.
5. Se documentó el procedimiento de migración con nombre de proyecto/rutas descubiertos desde labels de Coolify y el estado de roles/ownership tras restauraciones.

## Componentes originales preservados

No se modificaron controladores, modelos, rutas, autenticación, migraciones Laravel/SQL, Dockerfiles originales, Compose original ni workflow `backend-ci.yml`. Se conserva el cambio local preexistente de `backend/.env.example`. Los únicos ajustes que afectan ficheros versionados previos son los que ya estaban presentes en el árbol al comenzar esta fase (`frontend-web/vite.config.ts`); esta revisión no añade cambios al comportamiento de producción existente. El nuevo workflow es independiente.

## Diferencias respecto al entorno anterior

La nueva alternativa opera como un Compose independiente en raíz. Internamente el frontend accede a `/api/v1`; NGINX lo reenvía a `backend:8000`. PostgreSQL usa DNS de Docker `database`. Los archivos siguen usando el disco `multimedia` Laravel con persistencia local. Tailscale publica solo frontend y API combinados por Serve privado. No se modifica la instancia Tailscale del Debian host ni otros servicios presentes en el homelab.
