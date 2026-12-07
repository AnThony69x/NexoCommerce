# Laboratorio individual del grupo 02

Usa PHP compatible con Laravel 13, con las extensiones `pdo_sqlite` y `mbstring`. Si faltan las dependencias, ejecuta `composer install --working-dir=backend`.

Desde la raíz del repositorio ejecuta:

```shell
php laboratorio-grupo-02/demo.php
```

La demostración crea una base SQLite nueva en el directorio temporal del sistema y envía dos solicitudes JSON al kernel HTTP de Laravel. Acaba con un control de reversión y escribe en la terminal un JSON con las evidencias. Cada ejecución genera sus propios UUID.

Busca el mismo `correlation_id` en el evento, la auditoría y la notificación simulada. El observador verifica que una segunda conexión puede leer la solicitud cuando recibe el evento. El control final comprueba que revertir una inserción impide publicar el evento y ejecutar sus consumidores.

Los consumidores se ejecutan de forma síncrona tras confirmar la transacción. La notificación se simula con una fila en SQLite.
