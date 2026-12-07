# V6 · Pedidos y Pagos

Rama independiente desde `feat/desarrollo` en `fdef48a`. Usa las rutas y formularios existentes sin depender de V1 a V5.

## Operaciones y frontera de presentación

- `useAdminOrderDetail`: obtiene el pedido, calcula la acción visible y solicita la transición. El avance es PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO. Preparación exige pago aprobado. La API conserva la máquina de estados y autorización. Tras éxito o conflicto conocido se recarga el detalle. Un fallo de red se muestra en la confirmación. El contrato admite cancelar antes de LISTO. Agregar esa acción al panel requiere acordar su alcance.
- `useAdminPaymentReview`: confirma solo pagos pendientes de pedidos pendientes, bloquea envíos simultáneos y asocia el 422 de comentario. Las transferencias admiten comentario opcional y PASARELA no lo envía. Aprobar o rechazar recarga el recurso Pagos sin cambiar el estado del pedido.
- `useOrderPaymentRetry`: solo permite un nuevo pago para pedido pendiente con pago rechazado. Valida referencia o comprobante según método, evita envíos simultáneos y conserva los datos al fallar. Utiliza el selector de pago y los servicios existentes sin modificar checkout.
- Las páginas consumen valores, mensajes y callbacks de los hooks. `PaymentReviewDialog` muestra la confirmación y mantiene el foco en el comentario cuando falla. `AdminContext` mantiene la caché y `adminService` serializa el comentario. Si el listado de cuenta no trae artículos, no muestra un conteo falso.

## Verificación local

Chromium con Laravel y PostgreSQL locales, usuario nuevo y producto ficticio. El CLIENTE ajeno obtuvo 403 al consultar el pedido. El CLIENTE dueño obtuvo 403 al intentar verificar un pago. La API devolvió 400 al avanzar sin pago aprobado. El ADMIN rechazó una transferencia con comentario. El CLIENTE recibió foco en referencia tras intentar enviar sin ella, corrigió el valor y registró un nuevo pago con HTTP 201. El ADMIN aprobó el nuevo pago sin alterar PENDIENTE y completó las tres transiciones con respuesta satisfactoria. No se efectuaron pagos reales. Capturas en `NexoCommerce/Zona-B/V6/` dentro de las imágenes locales.

Las pruebas automatizadas cubren estados, actualización de detalle, errores 422, foco, valores preservados, registros obsoletos y concurrencia. Queda como P2 recorrer con lector de pantalla y ampliar las pruebas funcionales de recuperación de red y registro de transferencia desde la cuenta. La autorización y las decisiones finales siguen en Laravel.

## Pendientes de integración

| Pendiente | Responsable | Impacto y dependencia | Prioridad |
|---|---|---|---|
| Reactivar Publicaciones | Backend | TypeError en el repositorio antes de escribir en PostgreSQL. Bloquea V3 hasta corregir el import y verificar la regresión HTTP. | P1 |
| Mensajes 422 en español | Backend, integración frontend para traducir códigos | Mejora mensajes sin exponer texto interno. Requiere acordar claves estables y conservar el catálogo seguro. | P2 |
| Anticipación de tres días | Producto y backend | La regla de frontend es más estricta que el backend. Requiere decisión de producto y un contrato único para todos los clientes. | P2 |
| Restricciones y optimización de imágenes | Backend y UI/UX | Validación por destino, miniaturas y formatos de entrega requieren medir y distinguir las reglas de personalización y multimedia. | P2 |
| Base de pruebas separada | Infraestructura y backend | Aísla fixtures y pruebas concurrentes de los datos de uso local. Requisito operativo antes de ejecutar suites destructivas. | P2 |
| Cédula y RUC | Producto y backend | Sin campo contractual. Solo considerar tras acordar finalidad, validación y persistencia. | Condicional |

## Eventos para una integración posterior

El backend registra PedidoCreado, EstadoPedidoCambiado, PagoRegistrado y PagoVerificado y los consume en CrearAvisos para persistir notificaciones. No hay broadcast de dominio ni canales privados comprobados. Proponer avisos mínimos por identidad autorizada para invalidar la consulta afectada en AdminContext o en la cuenta, con recarga tras desconexión. Producción puede recargarse al confirmar una transición de pedido. Un aviso propio de configuración de capacidad requiere decidir y añadir un evento de backend.
