# Procedencia de configuraciones Debian

Paquetes fuente localizados en `infra/debian/imported/`, todos con SHA-256 verificado antes de inspección. Fechas UTC extraídas de nombres y manifiestos; el 7 de diciembre de 2026 UTC corresponde también al 6 de diciembre en Ecuador para las horas previas a las 05:00 UTC.

| Rol | Paquete vigente | Procedencia | Material versionado |
|---|---|---|---|
| Frontend | `frontend-frontend-20261207T030535Z.tar.gz` | Export real; UTC 2026-12-07 03:05:35 (Ecuador 2026-12-06 22:05:35) | Nginx, cache, drop-in, units/timer, script CD; symlink registrado como texto |
| Backend | `backend-backend-20261207T030200Z.tar.gz` | Export real; UTC 2026-12-07 03:02:00 (Ecuador 2026-12-06 22:02:00) | Nginx, PHP-FPM, OPcache, units/timer, sudoers y script CD; symlink como texto |
| Load Balancer | `loadbalancer-loadbalancer_-20261207T024639Z.tar.gz` | Export real vigente; UTC 2026-12-07 02:46:39 (Ecuador 2026-12-06 21:46:39) | HAProxy y drop-in actualizado de systemd |

Los archivos de configuración se copiaron sin restaurar UID/GID/modos privilegiados. Se mantienen como configuraciones reales exportadas, pero su empaquetado en el repositorio es texto de referencia, no instalador. Los volcados `nginx-effective.txt` y `php-fpm-effective.txt` estaban truncados (132 y 99 bytes) y no se versionan. El manifiesto del balanceador contiene rutas temporales absolutas; sus hashes internos no son portables, aunque el hash del paquete externo coincide. El archivo `haproxy-check.txt` tiene cero bytes y no constituye validación.

Se omitieron de la versión: manifiestos con paths variables temporales, salidas efectivas truncadas, checksum/manifiesto histórico del balanceador, estado de Tailscale, `.env`, secretos y claves privadas. El paquete anterior `loadbalancer-...023723Z` y su checksum se conservan en el área ignorada `imported/history/` como evidencia, no como fuente activa.

La sanitización automática no encontró marcadores evidentes de credenciales en los archivos empaquetados. La inspección manual confirmó únicamente reglas sudoers y configuración de infraestructura; los valores no sensibles (IPs/MagicDNS) se conservan para reflejar el entorno académico. La revisión no puede descartar secretos que no sigan patrones reconocibles; volver a revisar antes de publicar.


## Actualización manual del script CI/CD backend

El paquete backend indicado arriba conserva la versión exportada anterior. El 2026-12-06 a las 23:15:39 Ecuador (2026-12-07 04:15:39 UTC), se aplicó manualmente en Backend 1 la corrección de los dos formatos `printf`. La versión local vigente es `backend/scripts/nexocommerce-deploy.sh`, SHA-256 `81deb4593f463ccf83a61689eb93dff8fcc1fe1b50fc1b5e667b7dfbb5a4efb1`. La copia anterior se conserva en `backend/historical/nexocommerce-deploy-export-20261207T030200Z.sh`, SHA-256 `4d86957a0b86d275bdd6cabf32928df17ec2d71696a4d3c72b5c83d7131472d9`.

Durante la aplicación se reportaron exitosos pausa/reactivación del timer, `flock`, ausencia de transacciones pendientes, respaldo, sustitución atómica, sintaxis, SHA posterior y health check `{"status":"up"}`. Respaldo remoto: `/home/user/.local/bin/nexocommerce-deploy.sh.backup.20261207T041539Z`. Son resultados reportados, no repetidos en esta sesión. La ejecución automática posterior fue validada correctamente en ambos backends, sin actualizaciones disponibles. El despliegue de un nuevo commit y rollback real siguen pendientes. La guía de reversión está en `backend/proposed/APPLY-BACKEND-PRINTF-FIX.md`.

### Validación posterior a la corrección del CD backend

- Fecha local: 2026-12-06, 23:17:50 (UTC-05:00).
- Ejecución automática mediante systemd timer.
- SHA-256 del script vigente:
  `81deb4593f463ccf83a61689eb93dff8fcc1fe1b50fc1b5e667b7dfbb5a4efb1`
- Commit instalado y remoto:
  `714050b05535deb50591eb7ec89cd74abc21e243`
- Resultado: `success`.
- ExecMainStatus: `0`.
- No había actualizaciones disponibles.
- Health HTTPS: `{"status":"up"}`.
- Siguiente ejecución programada: 23:22:51.

Se confirma el funcionamiento automático del script corregido
en la ruta sin actualizaciones disponibles. Las pruebas de un
nuevo despliegue, recuperación de transacciones y rollback
real en producción continúan pendientes.

## Actualización de configuraciones — 2026-12-07

Las configuraciones operativas fueron recuperadas mediante
SCP desde las máquinas virtuales correspondientes.

| Archivo versionado | Procedencia |
|---|---|
| loadbalancer/haproxy/haproxy.cfg | VM loadbalancer |
| frontend/nginx/nexocommerce.conf | VM frontend |
| frontend/nginx/nexocommerce-cache.conf | VM frontend |
| validation/test-distributed-auth.py | Script ejecutado en loadbalancer |
| backend2/README.md | Aprovisionamiento y validaciones de Backend 2 |

Los archivos HAProxy y Nginx representan la configuración
posterior a la integración de Backend 2.

La configuración de caché multimedia no presentó cambios
respecto a la versión previamente consolidada.

Los archivos históricos se conservan como evidencia
de las etapas anteriores de implementación.

La prueba de autenticación distribuida obtuvo 24 PASS
y 0 FAIL.

Los resultados completos se documentan en VALIDATION.md.

No se incorporan archivos .env, credenciales, tokens,
claves privadas ni paquetes de exportación privados.
