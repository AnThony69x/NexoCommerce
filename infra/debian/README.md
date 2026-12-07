# Infraestructura Debian nativa de NexoCommerce

Este directorio documenta la instalación distribuida en VMs Debian 13 Trixie. Las configuraciones marcadas como **exportadas** proceden de los paquetes locales identificados en [procedencia](provenance.md). Son archivos reales recogidos el 6 de diciembre de 2026 en hora Ecuador (7 de diciembre UTC); no se han aplicado desde este repositorio. Las variantes en `backend/proposed/` son correcciones propuestas, no producción.

## Mecanismos independientes

| Mecanismo | Alcance | Documentación |
|---|---|---|
| Debian nativo | Frontend, HAProxy, dos backends, PostgreSQL y SFTP en VMs | Esta guía |
| Docker/EC2 | Flujo de imágenes Docker | `docs/INFRASTRUCTURE_AUDIT.md` |
| Coolify | Compose dedicado | `docs/COOLIFY_DEPLOYMENT.md` |

No se cambiaron workflows. El despliegue de VM sigue `main` y verifica el workflow `docker-release.yml` para el SHA exacto. El frontend utiliza HAProxy como upstream activo y distribuye solicitudes entre Backend 1 y Backend 2.

## Arquitectura

```mermaid
flowchart TD
  U[Internet] --> F[Tailscale Funnel HTTPS]
  F --> FE[Frontend: Nginx + React]
  FE --> C[Cache multimedia]
  FE -->|HTTPS privado| LB[HAProxy Round Robin]
  LB --> B1[Backend 1: Nginx + PHP-FPM]
  LB --> B2[Backend 2: Nginx + PHP-FPM]
  B1 --> DB[(PostgreSQL 17)]
  B2 --> DB
  B1 --> FS[SFTP File Server]
  B2 --> FS
```

Arquitectura implementada: Funnel → frontend con caché → HAProxy → Backend 1 y Backend 2 → PostgreSQL/SFTP compartidos. El cambio de upstream fue implementado y validado el 2026-12-07.

## Inventario y versiones

IPs académicas parametrizables: frontend `100.126.174.50`, backend `100.102.235.126`, backend2 `100.125.123.80`, PostgreSQL `100.81.83.27`, file-server `100.72.123.30`, loadbalancer `100.87.249.44`. No son valores para instalaciones generales.

| Rol | Paquetes confirmados en export | Estado reportado |
|---|---|---|
| Frontend | Nginx 1.26.3-3+deb13u12; Tailscale 1.102.4; Node 24.21.0 (reportado, fnm) | Nginx activo/habilitado; Funnel público |
| Backend | Nginx 1.26.3-3+deb13u12; PHP 8.5.13-3+debsuryorg13.1+1 CLI/FPM | Nginx y `php8.5-fpm.service` activos; Artisan Serve histórico inactivo |
| Load Balancer | HAProxy 3.0.11-1+deb13u5; Tailscale 1.102.3 | HAProxy activo/habilitado; Backend 1 y Backend 2 |

Los exportadores iniciales no registraron Node/fnm ni el inventario completo de unidades activas; Node 24.21.0 proviene del estado confirmado, no del manifiesto. Versiones de React/Vite/npm deben leerse del lockfile y `fnm` en la VM; no se infieren del paquete Debian.

## Configuraciones reales versionadas

- Frontend: `frontend/nginx/`, `frontend/systemd/`, `frontend/scripts/`.
- Backend: `backend/nginx/`, `backend/php-fpm/`, `backend/systemd/`, `backend/sudoers/`, `backend/scripts/`.
- Load Balancer: `loadbalancer/haproxy/`, `loadbalancer/systemd/`.
- Los archivos `sites-enabled-link.txt` registran el enlace exportado y su destino original. No se materializaron enlaces absolutos en este checkout.
- Se omitieron volcados efectivos truncados; los archivos de configuración fuente exportados son la referencia.
- No se restauraron propietarios ni permisos privilegiados del origen. Los scripts de despliegue se versionan con modo legible del repositorio; al instalar deben recibir modo `0700` para usuario `user`.

Los manifiestos completos y nombres de paquetes se conservan solo en el área local ignorada; detalles y hashes externos están en `provenance.md`.

## Frontend

Nginx sirve `/var/www/nexocommerce/current`, escucha en 80 y hace SPA fallback. `/health` responde estado frontend; `/backend-health` consulta `/up`. `/api/` usa HTTPS validado hacia `loadbalancer.tail364ad0.ts.net`, con balanceo entre ambos backends. MagicDNS resuelve con `100.100.100.100`.

La caché se limita a `/api/v1/multimedia/publico/`: zona `nexo_media`, 10 MB de índices, hasta 1 GB, inactividad 7 días, cache status 200 por 60 s, GET/HEAD, bloqueo 15 s, Authorization/Cookie excluidos, tipos JPEG/PNG/WebP, cabecera `X-Cache-Status`; no stale ni background update. La respuesta Laravel `Cache-Control: public, max-age=60` se respeta. Se observaron inicialmente respuestas 503 como MISS. Posteriormente se validó MISS→HIT con una imagen real.

Drop-in `nginx.service.d/nexocommerce.conf` ordena tras red y Tailscale, con reinicio ante fallo y 10 s. Funnel público `https://frontend.tail364ad0.ts.net` → `http://127.0.0.1:80`.

## Backend

Nginx escucha solo en `127.0.0.1:8000` y dirige a `public/index.php` por FastCGI mediante `/run/php/nexocommerce.sock`. Pool `nexocommerce`, workers `user`, socket `www-data:www-data`, 0660; pool `www` se deshabilita en producción según estado reportado. OPcache está configurado en `99-nexocommerce.ini`. Serve privado `https://backend.tail364ad0.ts.net` → `http://127.0.0.1:8000`.

`/up` es health check de aplicación y devuelve `{"status":"up"}`; no verifica necesariamente salud integral de PostgreSQL ni SFTP. PostgreSQL 17 remoto es compartido. File Server usa OpenSSH SFTP, puerto 22, usuario `nexocommerce`, raíz `/srv/nexocommerce`, autenticación por clave y verificación de fingerprint. File Server se reportó desconectado; no se agrega fallback de almacenamiento.

## Balanceador

HAProxy escucha en `127.0.0.1:8080`, stats privadas en `127.0.0.1:8404/stats`, runtime socket `/run/haproxy/admin.sock`. Round Robin está operativo con `backend1` y `backend2`, ambos con peso 1. Health check GET `/up`, estado HTTP 200, checks cada 5 s, fallos 3, recuperación 2. TLS upstream es obligatorio con CA del sistema, SNI y verifyhost individuales por servidor, con Host común `frontend.tail364ad0.ts.net`; no usa `verify none`. Límite global 2048, frontend 1024 y ocho conexiones por cada backend. Tailscale Serve privado `https://loadbalancer.tail364ad0.ts.net` → `http://127.0.0.1:8080`. No habilitar Funnel.

El drop-in `network.conf` espera red y tailscaled, reinicia ante fallo (5 s). El cambio ya se aplicó y una solicitud devolvió HTTP 200 con `X-Backend-Server: backend1`; la persistencia después de reinicio con este drop-in sigue pendiente.

## CI/CD systemd y recuperación

Frontend: `nexocommerce-frontend-deploy.timer` y oneshot; backend: `nexocommerce-deploy.timer` y oneshot. Ambos usan `OnBootSec=2min`, `OnUnitInactiveSec=5min`, `AccuracySec=10s`; un oneshot inactivo entre ciclos es normal. Scripts toman `main`, verifican el workflow `docker-release.yml` en GitHub Actions por `head_sha` exacto, requieren `completed/success`, descargan el archivo del SHA aprobado, construyen release aislado, mantienen `current` como symlink y prueban health check.

Backend ejecuta Composer sin dependencias dev, requisitos de plataforma, auditoría, `php artisan bd:verificar`, `config:cache`, reinicia `php8.5-fpm.service` y revisa `http://127.0.0.1:8000/up`. No corre migraciones/seeders automáticamente. Comparte `.env`, `secrets`, `storage/app`, logs y sesiones desde `shared`. Frontend ejecuta `npm ci`, `npm audit`, build y comprueba archivos; no reinicia Nginx.

**Defecto de alta severidad confirmado en export backend:** los dos formatos `printf` del marker pending y SHA de recuperación usan `\\n` literal. `mapfile` recibe una línea con backslashes y no dos campos; checksum/commit recuperado también queda inválido. Prueba reproducible: `validation/test-backend-state-printf.sh`. La variante `backend/proposed/nexocommerce-deploy.sh` corrige esos formatos únicamente; no está instalada ni corrige otros riesgos.

**Otros riesgos pendientes de corrección integral:** se abre `state/deploy.lock` antes de crear/validar `state`; la transacción no registra el nuevo release/SHA ni estado de fase; SIGKILL entre `current` y reinicio deja una recuperación ambigua; las escrituras temporales no sincronizan explícitamente archivo/directorio antes del rename; el rollback no verifica el resultado de reinicio antes de limpiar pending; los errores de API/red abortan por `set -e` sin registro `failed-commit`, causando reintentos periódicos. El control SHA del workflow sí filtra por SHA, rama `main`, evento push y estado/conclusión, pero escoge el último run devuelto por orden `created_at`; no valida `workflow_id` explícito ni maneja de forma diferenciada 404/rate limiting. Revisar el workflow y política antes de cambios futuros.

El frontend protege concurrencia y conserva `previous`, pero prepara releases antes de comprobar que `main` no cambió; si cambia durante build, deja artefactos parciales. Si se interrumpe justo después de cambiar `current` y antes del health check/estado, no existe journal de transacción que garantice recuperación automática. `deployed-commit` se deriva del nombre de `current`, por lo que el marcador es implícito.

Los permisos sudoers exportados permiten reiniciar PHP-FPM y también el servicio Artisan Serve histórico. La segunda regla ya no es necesaria en el diseño activo y queda como hallazgo; no retirarla de la VM sin autorización.

## Orden de instalación/arranque (procedimiento, no ejecutado)

1. Instalar Debian 13, paquetes y usuario según inventario aprobado; configurar red/Tailscale con identidad nueva.
2. Instalar archivos Nginx/PHP-FPM/HAProxy revisados como `root:root`; validar con parsers antes de activar.
3. Crear releases/shared/state con propietario y permisos específicos; instalar scripts CD como `user:user 0700`, sudoers con `0440` y `visudo -cf`.
4. Habilitar timers y unidades requeridos; confirmar red y Tailscale antes de Nginx/HAProxy.
5. Configurar Serve/Funnel desde procedimiento declarativo del sistema administrador, no copiando identidad Tailscale.
6. Ejecutar health checks y revisar logs. No automatizar migraciones ni cambiar variables productivas.

Los dominios/valores actuales están fijados en los archivos reales. La parametrización para instalaciones nuevas debe hacerse en plantillas separadas y revisadas, preservando el upstream actualmente desplegado.

## Acceso administrativo académico

Ejemplos informados, no valores universales:

```bash
ssh -p 2222 user@127.0.0.1                  # Load Balancer
ssh -p 2223 user@127.0.0.1                  # Frontend
ssh -J user@127.0.0.1:2222 user@100.102.235.126  # Backend por ProxyJump
```

No contienen credenciales. El fingerprint SSH coincidente observado para Backend 1, File Server y otras entradas es indicio de posible reutilización de claves de host tras clonación. Pendiente verificar de forma independiente; no regenerar claves durante esta fase.

## Procedimiento de aprovisionamiento de Backend 2

Clonar sin copiar identidad: MAC propia, `/etc/machine-id` regenerado según procedimiento Debian, claves host SSH nuevas, alta/autorización Tailscale independiente. No copiar `/var/lib/tailscale` ni claves. Instalar misma versión de aplicación y configuración compatible; distribuir `APP_KEY` de forma segura fuera del repositorio. Validar sesiones/auth, caché, colas, almacenamiento SFTP compartido y estrategia de despliegue coordinado; evitar releases incompatibles durante despliegues escalonados. Asignar IP/FQDN/certificado/SNI/Host propios; agregar solo después de health checks. Probar Round Robin y caída de un nodo antes del cambio reversible del upstream.

## Rendimiento observado (2026-12-06 Ecuador)

| Prueba | Artisan Serve | PHP-FPM |
|---|---:|---:|
| Catálogo individual, promedio | 7.915 s | 7.176 s |
| Cuatro catálogos simultáneos | 28.945 s | 7.123 s |
| Catálogo + cuatro imágenes simultáneas | 26.173 s | 7.712 s |

Reducción concurrencia: `(28.945-7.123)/28.945 = 75.39%`; razón de tiempos `28.945/7.123 = 4.06x`. Carga mixta `(26.173-7.712)/26.173 = 70.54%`. HTTP 200 en las pruebas reportadas; RAM usada 546 MiB, disponible 3.3 GiB, swap 0. PostgreSQL remoto, SFTP y Tailscale aportan latencia.

Directo (s): `1.104706, 0.087573, 0.094038, 0.121042, 0.087122`. HAProxy (s): `0.133620, 0.102548, 0.079634, 0.060602, 0.056470`.

| Serie | Promedio | Mediana | Sin primera muestra |
|---|---:|---:|---:|
| Directa | 0.298896 | 0.094038 | 0.097444 |
| HAProxy | 0.086575 | 0.079634 | 0.074814 |

La diferencia no demuestra que HAProxy causara por sí solo la mejora. RTT observados: frontend→LB 1 ms; LB→backend 15 ms. Tras reinicio: HAProxy iniciado 21:16:23, backend DOWN por red, UP 21:16:38 tras HTTP 200; acceso exitoso 21:17:40. Recuperación de conectividad 15 s, no failover entre dos backends.

## Estado y pendientes

Implementado/validado según evidencia proporcionada: frontend Nginx/React/Funnel, backend Nginx+PHP-FPM/OPcache/Serve, timers persistentes tras reinicio previo, caché configurada y exclusión observada de 503, HAProxy con Backend 1 y recuperación de conectividad. Esta consolidación no volvió a probar las VM.

Completado: recuperación y validación de PostgreSQL y File Server; caché MISS→HIT; incorporación de Backend 2; Round Robin; failover confirmado por el operador; recuperación automática; activación del upstream HAProxy y autenticación distribuida 24/24.

Pendiente: despliegue de un nuevo commit; rollback controlado; endurecimiento integral de la transacción CI/CD; reinicio con el nuevo drop-in HAProxy; revisión de identidades SSH originales; trusted proxies; health checks de dependencias y coordinación de despliegues. No ejecutar estas pruebas en producción.

## Validación local

Los exportadores y scripts de prueba se validan con `bash -n`; `git diff --check` y escaneo de secretos se registran en la entrega de esta rama. `systemd-analyze`, Nginx, HAProxy, PHP-FPM y `visudo` dependen de binarios locales/VM; si faltan, la validación queda pendiente, no aprobada. Los comandos `nginx -t`, `php-fpm8.5 -t`, `haproxy -c`, `systemd-analyze verify` y `visudo -cf` deben ejecutarse en un entorno Debian equivalente antes de cualquier instalación.

## Exportadores (fuera del conjunto revisable)

Los exportadores de la sesión tienen una reescritura incompleta. Se conservaron junto con sus `.original` en `infra/debian/.private-exporter-work/`, ignorado por Git. Los `.original` son una versión anterior, no la última versión corregida; también contienen problemas de permisos/`sudo` y no se certifican como funcionales. No se publica ni recomienda ejecutar exportadores en este estado. Su endurecimiento queda pendiente y fuera del conjunto versionable.

## Estado de CI/CD tras auditoría de scripts reales

`backend/historical/nexocommerce-deploy-export-20261207T030200Z.sh` conserva la exportación previa, con SHA-256 `4d86957a0b86d275bdd6cabf32928df17ec2d71696a4d3c72b5c83d7131472d9`. `backend/scripts/nexocommerce-deploy.sh` es la versión corregida actualmente desplegada, aplicada manualmente en Backend 1 el 2026-12-06 a las 23:15:39 Ecuador (2026-12-07 04:15:39 UTC), con SHA-256 `81deb4593f463ccf83a61689eb93dff8fcc1fe1b50fc1b5e667b7dfbb5a4efb1`. Cambian solo los dos formatos `printf` de las líneas 76 y 250 de la copia histórica. La prueba aislada valida los formatos, no equivale a despliegue o rollback real. Se reportaron exitosos pausa/reactivación del timer, `flock`, pending ausente, respaldo, sustitución atómica, `bash -n`, SHA y health check `{"status":"up"}`. La ejecución automática posterior fue validada el 2026-12-06 a las 23:17:50 Ecuador, con Result=success y ExecMainStatus=0. El despliegue de un nuevo commit y rollback real siguen pendientes. Ver la guía conservada en `backend/proposed/APPLY-BACKEND-PRINTF-FIX.md`.

Hallazgos adicionales: **Alto** — estado/transacción backend no protege todas las interrupciones y `state` se usa para lock antes de validarse; rollback no demuestra éxito antes de cerrar el pending. **Medio** — errores HTTP/API/rate limit no se distinguen; con `set -e` el timer puede reintentar sin un marker de fallo. **Medio** — frontend no mantiene journal de transacción alrededor del switch a `current`, y un cambio de `main` durante build deja preparación. **Bajo** — los dos scripts comparten supuestos de ruta y requieren instalación con permisos correctos. Ningún script se ejecutó en una VM.

## Validación experimental

Consultar [VALIDATION.md](./VALIDATION.md) para los resultados
de las pruebas de conectividad, PostgreSQL v4.3.2, SFTP,
PHP-FPM, concurrencia, caché multimedia y CI/CD.

---

## Arquitectura operativa — actualización 2026-12-07

La infraestructura distribuida está implementada sobre seis
máquinas virtuales Debian 13 Trixie.

    Internet
       |
    Tailscale Funnel (HTTPS)
       |
    Frontend (React + Nginx + Cache)
       |
    HAProxy (Round Robin + Failover)
       |
       +------------------+
       |                  |
    Backend 1          Backend 2
    Laravel            Laravel
    PHP-FPM 8.5        PHP-FPM 8.5
       |                  |
       +------------------+
       |                  |
    PostgreSQL 17      File Server SFTP

### Nodos operativos

| Servicio | Hostname | IP Tailscale |
|---|---|---|
| Frontend | frontend | 100.126.174.50 |
| Load Balancer | loadbalancer | 100.87.249.44 |
| Backend 1 | backend | 100.102.235.126 |
| Backend 2 | backend2 | 100.125.123.80 |
| PostgreSQL | postgresql | 100.81.83.27 |
| File Server | file-server | 100.72.123.30 |

### Resultados de implementación

- Dos backends operativos con HTTPS independiente.
- Balanceo Round Robin con distribución observada 50/50.
- Failover y recuperación automática de Backend 2.
- PostgreSQL y SFTP compartidos.
- Acceso público mediante Tailscale Funnel.
- Caché multimedia Nginx validada mediante MISS y HIT.
- Autenticación distribuida: 24/24 pruebas exitosas.
- CI/CD mediante temporizadores systemd independientes.
- Verificación estricta de certificados TLS.

### Documentación complementaria

- [Backend 2](backend2/README.md).
- [Resultados de validación](VALIDATION.md).
- [Prueba de autenticación](validation/test-distributed-auth.py).

Esta sección actualiza el estado de la arquitectura
descrito en las secciones históricas anteriores.

La infraestructura dispone de redundancia en la capa backend,
pero no de alta disponibilidad integral.

EC2, Docker y Coolify permanecen independientes.
