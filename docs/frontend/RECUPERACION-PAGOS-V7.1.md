# V7.1 — Recuperación del pago de un pedido

La rama `frontend-web/fix-recuperacion-pagos` parte de `7466a2d` en `feat/desarrollo`. La auditoría del comportamiento anterior está publicada en [V7](https://github.com/AnThony69x/NexoCommerce/blob/d91d76dc6819f5db9d971d7d4a9c03e873215fed/docs/frontend/AUDITORIA-PAGOS-TRANSFERENCIA.md). Se reutiliza `useOrderPaymentRetry` de V6 (`717651a`) con la extensión de V7.1. Al integrar V6 se debe conservar una sola versión del hook, sus regresiones y el detalle de cuenta. La rama se puede ejecutar y revisar desde desarrollo sin integrar el resto de V6.

## Comportamiento y contratos

- El detalle carga `GET /api/v1/pedidos/{id}` y, una vez autorizado el pedido, `GET /api/v1/pedidos/{id}/pago`. Un pedido pendiente permite registrar el primer pago con `data: null` o reemplazar uno rechazado. Los pagos activos o reembolsados y los pedidos cancelados quedan fuera de la acción. El motivo se lee de `comprobante.comentario_revision` del pago rechazado y se muestra como texto.
- La acción vuelve a consultar el pago antes de enviar. Usa `POST /api/v1/multimedia` y `POST /api/v1/pagos` sobre el ID existente, con el importe definitivo del pedido. El servidor conserva la decisión final en carreras o cambios de estado.
- Si hay un error de red o de servidor al registrar un pago, se consulta su estado. Si el servidor responde `PAG_PAGO_ACTIVO`, se conserva un aviso y se presenta el estado consultado. Si el resultado sigue siendo incierto, el siguiente intento comienza con otra lectura. Los errores de validación se mantienen en sus campos.
- Cuando se pierde la respuesta de creación, checkout indica que falta confirmación y lleva a Mis pedidos. Para identificar de forma inequívoca el pedido de un intento sin respuesta se necesita idempotencia de creación en backend. V7.1 nunca identifica pedidos por importe, cercanía temporal o posición en la lista.

## Evidencia funcional local

Laravel, PostgreSQL y Chromium se ejecutaron en loopback con datos ficticios. Se completó el checkout de transferencia, se rechazó el pago desde la API y se comprobó que el cliente veía el motivo como texto y podía registrar un nuevo comprobante. Se descartó la respuesta 201 de creación desde Chromium. El cliente abrió el pedido existente, registró el primer pago y la consulta de otro cliente recibió 403. Al descartar el 201 de registro del pago, checkout presentó el estado pendiente recuperado por consulta. PostgreSQL confirmó tres pedidos, cuatro intentos de pago y stock de 6 a 3. El pedido recuperado conservó su total de 5,00 y el pago registró ese mismo importe.

Las regresiones del frontend cubren la elegibilidad, importe, concurrencia local, estado cambiante, autorización, representación del motivo y manejo de red. Al revisar el diff se comprobó que la vuelta desde un error incierto no dispara otro pedido, que el monto proviene del backend y que la carga de un pedido ajeno no expone el pago. Se mantienen los estilos existentes en los archivos mixtos.

## Pendientes

- **P1 de Publicaciones**, fuera de V7.1. PR #43 bloqueado por el TypeError de reactivación. Los PR #41 a #43 siguen abiertos con CI exitoso y sin aprobación formal registrada. V4, V5 y V6 siguen como ramas divergentes sin PR asociado.
- **P2 de recuperación.** Idempotencia con un identificador del intento para recuperar el pedido si falta su respuesta. Si el archivo ya se cargó pero el pago no se creó, un reintento puede generar otra carga sin asociar. El servidor debe acordar cómo reutilizar o limpiar esas cargas.
- **Decisiones de producto y backend.** Cuentas bancarias e instrucciones, plazo de transferencia, expiración, reposición automática, reembolso, conciliación bancaria, idempotencia con contratos nuevos, validación estructural de archivos y comprobantes repetidos por contenido.
