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
