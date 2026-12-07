# Validación de infraestructura nativa Debian

Fecha: 7 de diciembre de 2026.

Commit de aplicación desplegado:
`714050b05535deb50591eb7ec89cd74abc21e243`.

Entorno: infraestructura distribuida de pruebas.
Producción EC2 fuera del alcance de esta validación.

## 1. PostgreSQL

Se recuperó la VM original PostgreSQL 17 mediante Tailscale,
conservando su dirección IP y las credenciales de aplicación.

- IP Tailscale: 100.81.83.27.
- Conexión directa P2P desde Backend 1.
- RTT mínimo: 14,793 ms.
- RTT promedio: 16,301 ms.
- RTT máximo: 18,183 ms.
- Pérdida de paquetes: 0 % en cinco muestras.
- Cifrado PostgreSQL: TLS 1.3.
- Cipher: TLS_AES_256_GCM_SHA384.

### Rendimiento SQL

| Medición | Promedio |
|---|---:|
| Consultas anteriores | 615,915 ms |
| Consultas actuales | 46,758 ms |

Reducción observada: aproximadamente 92,4 %.

Se excluye la primera consulta de cada serie para comparar
consultas con la conexión establecida.

La estabilidad prolongada de Tailscale y la verificación
estricta de identidad del certificado siguen pendientes.

### Actualización del esquema

La VM original correspondía a un estado anterior a la
ejecución de los datos de demostración.

El esquema anterior presentaba incompatibilidades con el
backend vigente, incluyendo la ausencia de la columna
`media.multimedia.modulo`.

Se instaló el esquema oficial v4.3.2 mediante los archivos
SQL del commit desplegado.

| Característica | Anterior | Actual |
|---|---|---|
| Tablas | 36 | 44 |
| Esquemas | 9 | 11 |
| Columnas multimedia | 12 | 14 |
| ID multimedia | INTEGER | BIGINT IDENTITY |
| Columna modulo | Ausente | Presente |
| Columna descripcion | Ausente | Presente |

La instalación finalizó correctamente mediante COMMIT.

Se conservaron las siguientes bases:

- NexoCommerce: esquema actualizado, propietario postgres.
- NexoCommerce_legacy: esquema anterior conservado.

También se generó un respaldo PostgreSQL en formato custom
de 264 KiB. Se verificó la lectura de su índice mediante
pg_restore, sin ejecutar una restauración completa.

### Seguridad PostgreSQL

El instalador incorporó los roles:

- nexo_app.
- nexo_auditor.
- nexo_captura.
- nexo_exportador.

La cuenta de aplicación existente conserva sus credenciales
y pertenece a nexo_app.

Permisos comprobados:

| Operación | Resultado |
|---|---|
| SELECT sobre productos | PASS |
| INSERT sobre productos | PASS |
| INSERT sobre multimedia | PASS |
| TRUNCATE sobre productos | Denegado |
| Conexión desde Laravel | PASS |

### Datos de demostración

IntegrationDemoSeeder finalizó en 129,199 segundos.

| Entidad | Registros confirmados |
|---|---:|
| Productos | 15 |
| Multimedia | 12 |
| Usuarios | 3 |
| Pedidos | 5 |

El catálogo público devuelve 12 productos en la primera
página, con 15 productos totales y dos páginas.

No se ejecutaron migraciones Laravel sobre la base.

## 2. File Server

Se recuperó el servidor SFTP original.

- IP Tailscale: 100.72.123.30.
- Conexión directa observada desde Backend 1.
- Latencia ICMP promedio: 26,516 ms.
- Pérdida observada: 0 % en seis paquetes.
- Rendimiento de lectura SFTP: aproximadamente 4,94 MiB/s.
- Tres imágenes verificadas contra los fixtures originales.

| Archivo | SHA-256 |
|---|---|
| demo-detalles-cajas.png | c32e5b15a3da0363b294ecd4730b79ee99fc013722dbe57ce8efd25a8353d4d8 |
| demo-detalles-dulces.png | 35b478f911928477d6317bc576d951765d74efa5cdd839a55cc737708e1a7380 |
| demo-detalles-kits.png | 0ab44fc2595dee6346b60ee4d7a7338f6bb51b4e9a1782ec1c54a371288b7726 |

Las verificaciones de integridad fueron exitosas.

No se modificó la configuración de Tailscale para recuperar
la conexión directa.

La ejecución posterior del seeder puede crear o actualizar
archivos de demostración en el almacenamiento SFTP.

## 3. Backend 1

Tecnologías activas:

- Debian 13.
- Nginx.
- PHP 8.5-FPM.
- OPcache.
- Laravel.
- PostgreSQL remoto.
- Almacenamiento SFTP.
- Tailscale Serve.
- systemd para despliegue automático.

### Benchmark del catálogo

Endpoint: GET /api/v1/productos.

Cinco solicitudes secuenciales con catálogo poblado:

| Solicitud | Tiempo total (s) | HTTP | Bytes |
|---|---:|---:|---:|
| 1 | 0,648521 | 200 | 5571 |
| 2 | 0,655854 | 200 | 5571 |
| 3 | 8,751829 | 200 | 5571 |
| 4 | 0,941956 | 200 | 5571 |
| 5 | 0,693170 | 200 | 5571 |

- Promedio: 2,338266 s.
- Mediana: 0,693170 s.
- Promedio excluyendo el pico: 0,734875 s.
- Solicitudes exitosas: 5/5.

Se registró un pico aislado de latencia de 8,751829 segundos.
Su causa permanece pendiente de diagnóstico.

### Benchmark concurrente

Cuatro solicitudes simultáneas:

| Solicitud | Tiempo total (s) | HTTP |
|---|---:|---:|
| 1 | 0,668120 | 200 |
| 2 | 0,662813 | 200 |
| 3 | 0,670317 | 200 |
| 4 | 0,673083 | 200 |

Tiempo total del lote: 0,695 segundos.

### Comparación histórica

| Arquitectura | Cuatro solicitudes concurrentes |
|---|---:|
| PHP Artisan Serve | 28,945 s |
| Nginx + PHP-FPM anterior | 7,123 s |
| Infraestructura actual | 0,695 s |

Reducciones observadas:

- Frente a Artisan Serve: aproximadamente 97,6 %.
- Frente a PHP-FPM anterior: aproximadamente 90,2 %.

Las mediciones corresponden a distintas condiciones de
infraestructura y conectividad. No constituyen una prueba
aislada del impacto exclusivo de PHP-FPM.

## 4. Caché multimedia de Nginx

La caché se encuentra en la VM Frontend.

Endpoint probado:

GET /api/v1/multimedia/publico/productos/demo-detalles-cajas.png

Características:

- MIME: image/png.
- Tamaño: 2359730 bytes.
- TTL: 60 segundos.
- Almacenamiento local en Nginx.
- Exclusión de solicitudes con Cookie o Authorization.
- Exclusión de respuestas de error y contenido no autorizado
  por las reglas de caché.

### Rendimiento observado

| Solicitud | Caché | Tiempo total (s) | HTTP |
|---|---|---:|---:|
| 1 | MISS | 7,582014 | 200 |
| 2 | HIT | 0,001763 | 200 |
| 3 | HIT | 0,001738 | 200 |
| 4 | HIT | 0,002107 | 200 |

Promedio HIT: aproximadamente 1,869 ms.

Reducción observada del tiempo local: aproximadamente 99,98 %.

Las mediciones se realizaron desde la propia VM Frontend,
no desde clientes externos a través de Internet.

### Validaciones funcionales

| Prueba | Resultado |
|---|---|
| Primera solicitud | MISS - PASS |
| Solicitudes repetidas | HIT - PASS |
| Expiración | EXPIRED - PASS |
| Solicitud con Cookie | BYPASS - PASS |
| Solicitud con Authorization | BYPASS - PASS |
| Respuestas HTTP 404 | MISS repetido - PASS |
| Integridad SHA-256 | PASS |

SHA-256 de la imagen entregada:

c32e5b15a3da0363b294ecd4730b79ee99fc013722dbe57ce8efd25a8353d4d8

El hash coincide con el archivo original.

Estas pruebas validan los comportamientos observados de
la caché, no una auditoría integral de seguridad.

## 5. CI/CD

El temporizador de Backend 1 fue reactivado después de
la actualización de PostgreSQL.

- Servicio: nexocommerce-deploy.service.
- Temporizador: nexocommerce-deploy.timer.
- Intervalo: cinco minutos después de finalizar.
- Última ejecución comprobada: 01:24:04.
- Finalización: 01:24:05.
- Próxima ejecución programada: 01:29:05.
- Zona horaria: UTC-05:00.
- Result: success.
- ExecMainStatus: 0.
- Commit remoto e instalado coincidentes.

La ejecución comprobada corresponde a la ruta sin
actualizaciones disponibles.

El despliegue de una versión nueva y el rollback real
continúan pendientes de validación.

El PR #34 tenía cuatro verificaciones CI exitosas antes
de esta actualización documental y permanece en borrador.

## 6. Estado de la infraestructura

| Componente | Estado |
|---|---|
| Frontend | Operativo |
| Backend 1 | Operativo |
| PostgreSQL | Operativo |
| File Server | Operativo |
| Caché multimedia | Validada |
| CI/CD | Operativo en ruta sin actualizaciones |
| HAProxy | Preparado con Backend 1 |
| Backend 2 | Pendiente |
| Balanceo entre dos nodos | Pendiente |
| Failover | Pendiente |

El frontend continúa utilizando Backend 1 directamente.

## 7. Siguiente fase

1. Incorporar Backend 2 mediante clonación controlada.
2. Configurar hostname, machine-id, claves SSH e identidad
   Tailscale independientes.
3. Validar acceso a PostgreSQL y File Server.
4. Comprobar la configuración compartida de aplicación.
5. Validar CI/CD de ambos nodos.
6. Incorporar Backend 2 a HAProxy con Round Robin.
7. Validar distribución de solicitudes y failover.
8. Cambiar de forma controlada el upstream del frontend.
9. Repetir pruebas funcionales y de rendimiento.
10. Actualizar el PR de infraestructura.

## 8. Limitaciones pendientes

- Estabilidad prolongada de las conexiones P2P.
- Diagnóstico del pico aislado de latencia.
- Restauración completa del respaldo PostgreSQL.
- Validación estricta de identidad del certificado PostgreSQL.
- Despliegue de una nueva versión y rollback real.
- Balanceo y failover entre dos backends.
- Validación integral desde clientes externos.

Las pruebas realizadas corresponden al entorno Debian
de pruebas. No se realizaron cambios en EC2, Docker,
Coolify ni en la infraestructura de producción.

---

## Validación de escalabilidad horizontal — 2026-12-07

### Incorporación de Backend 2

Se incorporó un segundo backend Debian 13 mediante clonación,
regeneración de identidades y registro independiente en Tailscale.

Ambos nodos utilizan el commit:

714050b05535deb50591eb7ec89cd74abc21e243

Se verificó la coincidencia de APP_KEY, configuración
de autenticación y acceso a PostgreSQL y SFTP.

### PostgreSQL

| Métrica | Backend 1 | Backend 2 |
|---|---:|---:|
| Consulta SQL inicial | 261.47 ms | 25.94 ms |
| Promedio de consultas posteriores | 46.76 ms | 2.16 ms |
| Productos disponibles | 15 | 15 |

Backend 2 presentó conectividad directa hacia PostgreSQL
con una latencia observada de aproximadamente 1 ms.

### Integridad SFTP

Backend 2 recuperó correctamente la imagen de prueba.

- Tamaño: 2359730 bytes.
- Tiempo de lectura: 6.577 segundos.
- Velocidad: 0.342 MiB/s.
- SHA-256:

c32e5b15a3da0363b294ecd4730b79ee99fc013722dbe57ce8efd25a8353d4d8

La conexión inicialmente utilizó DERP.
Los resultados dependen de las condiciones de red.

### Rendimiento local del catálogo

| Métrica | Backend 1 | Backend 2 |
|---|---:|---:|
| Mediana secuencial | 693.17 ms | 64.86 ms |
| Promedio secuencial | 2338.27 ms | 80.84 ms |
| Tiempo total de cuatro solicitudes concurrentes | 695 ms | 191 ms |

Las pruebas corresponden a muestras reducidas y no
constituyen una prueba exhaustiva de carga.

### HAProxy Round Robin

Se configuraron dos servidores con peso 1 y límite
de ocho conexiones simultáneas por servidor.

- Backend 1: UP.
- Backend 2: UP.
- Health checks: L7OK.
- Verificación TLS: habilitada.
- Solicitudes acumuladas: 22.
- Solicitudes Backend 1: 11.
- Solicitudes Backend 2: 11.
- Distribución observada: 50/50.

| Catálogo mediante HAProxy | Tiempo promedio |
|---|---:|
| Backend 1 | 698.10 ms |
| Backend 2 | 66.94 ms |

Se observaron diez respuestas HTTP 200 consecutivas,
alternando correctamente entre ambos servidores.

### Failover y recuperación

Se realizó una interrupción controlada de PHP-FPM
en Backend 2, manteniendo su conectividad Tailscale.

El operador confirmó el funcionamiento del failover.
No se conservó la salida del estado DOWN en el registro
de esta validación.

Tras restaurar PHP-FPM se observaron seis respuestas
HTTP 200, tres por cada backend, sin reiniciar HAProxy.

La recuperación automática quedó comprobada.

### Integración del frontend

Nginx fue actualizado para utilizar como upstream:

https://loadbalancer.tail364ad0.ts.net

Se mantuvieron la validación TLS, las rutas existentes,
la caché multimedia y la configuración de React.

Las comprobaciones públicas de frontend y backend
resultaron exitosas.

Se observaron seis solicitudes públicas al catálogo,
todas HTTP 200 y distribuidas equitativamente.

| Catálogo público | Tiempo promedio |
|---|---:|
| Backend 1 | 1.471 s |
| Backend 2 | 0.907 s |

### Caché multimedia posterior a la integración

| Solicitud | Estado | Tiempo |
|---|---|---:|
| 1 | MISS | 4.734399 s |
| 2 | HIT | 0.001480 s |
| 3 | HIT | 0.001188 s |
| 4 | HIT | 0.001248 s |

Todas las respuestas devolvieron HTTP 200 y 2359730 bytes.

Promedio HIT: 1.305 ms.

Reducción observada del tiempo local: 99.97 %.

Estas mediciones corresponden al frontend local,
no a descargas desde Internet.

### Autenticación distribuida

Se realizaron pruebas con tokens Bearer de Laravel Sanctum.

| Escenario | PASS | FAIL |
|---|---:|---:|
| Backend 1 hacia Backend 2 | 6 | 0 |
| Backend 2 hacia Backend 1 | 6 | 0 |
| Acceso HTTPS mediante frontend y HAProxy | 12 | 0 |
| Total | 24 | 0 |

Se verificaron:

- Generación de tokens.
- Reconocimiento de tokens entre nodos.
- Consultas autenticadas distribuidas.
- Revocación de tokens desde otro backend.
- Respuestas HTTP 401 posteriores a la revocación.

No se requiere afinidad de sesión para el mecanismo
Bearer validado.

Script reproducible:

    python3 infra/debian/validation/test-distributed-auth.py

El script solicita las credenciales interactivamente.

### CI/CD Backend 2

Se activó el temporizador nexocommerce-deploy.timer.

Primera ejecución observada: 2026-12-07 02:18:21 -05.

- Result: success.
- ExecMainStatus: 0.
- Commit instalado y remoto: idénticos.
- Resultado: no hay actualizaciones disponibles.

No se realizó un despliegue de una versión nueva
ni una prueba de rollback real.

### Auditoría Laravel

No se encontraron configuraciones explícitas de
trusted proxies ni usos directos de los patrones
de caché y rate limiting inspeccionados.

No se modificó el código funcional de Laravel.

### Limitaciones y mejoras pendientes

- Configuración segura de trusted proxies y cabeceras HTTPS.
- Coordinación de despliegues entre ambos backends.
- Validación de despliegue y rollback reales.
- Recuperación integral de transacciones CD.
- Health checks de PostgreSQL y SFTP.
- Endurecimiento de exportadores.
- Evaluación de caché distribuida si resulta necesaria.
- Redundancia de PostgreSQL, SFTP, HAProxy y frontend.

La infraestructura dispone de redundancia en la capa
backend, pero no de alta disponibilidad integral.

EC2, Docker y Coolify permanecieron sin modificaciones
durante esta intervención.
