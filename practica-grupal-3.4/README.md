# Proyecto grupal 3.4

La práctica reproduce un cambio de estado de NexoCommerce mediante la API de pedidos. Utiliza una base PostgreSQL de pruebas inicializada con `database/instalar.sql` y configura el backend para que apunte a esa base.

Desde `backend`, con las dependencias instaladas, ejecuta:

```shell
php vendor/bin/phpunit ../practica-grupal-3.4/EvidenciaPedidoTest.php
```

La prueba crea un pedido y aprueba su pago, confirma que el pedido sigue pendiente y llama al endpoint de administración para iniciar la preparación. Un listener de observación captura `EstadoPedidoCambiado` y el consumidor real `CrearAvisos` guarda el aviso. La salida contiene el estado previo, los datos del evento y la notificación recuperada por el cliente. La transacción de prueba revierte los datos al finalizar.
