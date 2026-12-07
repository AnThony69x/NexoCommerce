# Auditoría de pagos por transferencia bancaria

Estado: avance V7. Base examinada: `fdef48ab2d56ce54b19bca35ef8fdc4742b5cc9d`. V6 se consideró como entrega pendiente, por separado de los comportamientos de la base. Las conclusiones de código y las pruebas funcionales se distinguen en este documento.

## Resumen

El sistema permite registrar un comprobante, revisar manualmente el pago y avanzar un pedido cuando se aprueba. En la revisión inicial no se encontró una fuente de datos bancarios en el flujo de checkout ni una integración de conciliación bancaria. La aprobación es una decisión manual de un administrador. El archivo acredita que se presentó un comprobante y no acredita que el dinero ingresó. Quedan por acordar las instrucciones bancarias, la recuperación de pedidos sin pago confirmado y el tratamiento de pagos externos duplicados o devoluciones.

## Archivos y ciclo actual

| Tramo | Implementación examinada |
|---|---|
| Selección y confirmación | `CheckoutPage.tsx`, `PaymentMethodSelector.tsx`, `OrderConfirmation.tsx`; las solicitudes salen de `ordersService.ts` y `paymentsService.ts`. |
| Cuenta | `MisPedidosPage.tsx` y `MiPedidoDetallePage.tsx`; V6 agrega `useOrderPaymentRetry`. |
| Administración | `AdminPaymentsPage.tsx`, `AdminOrderDetailPage.tsx`, `AdminContext.tsx` y `adminService.ts`. V6 agrega `PaymentReviewDialog`, `useAdminPaymentReview` y `useAdminOrderDetail`. |
| API | `PedidoController`, `PagoController`, `MultimediaController`, `RegistrarPagoRequest`, `VerificarPagoRequest` y `SubirMultimediaRequest`. |
| Transacciones | `PedidoRepositorioEloquent` y `PagoRepositorioEloquent`, esquemas `06_ventas.sql` y `08_pagos.sql`; descarga en `DescargarMultimedia`. |

```text
Carrito → Checkout → POST /pedidos → pedido PENDIENTE
  → POST /multimedia (destino comprobantes) → archivo privado
  → POST /pagos → pago PENDIENTE
  → PATCH /admin/pagos/{id}/verificar → APROBADO o RECHAZADO
  → PATCH /admin/pedidos/{id}/estado → avance administrativo
```

Las rutas se expresan sin el prefijo común `/api/v1`. La interfaz valida el archivo antes de confirmar; el pedido se crea antes de subirlo y registrar el pago. La API recalcula el total desde el carrito, compara `total_esperado` y rechaza registrar un monto distinto del pedido (`PAG_MONTO_INVALIDO`). El flujo actual fija envío y descuento a cero en el servidor. El total del pedido es el importe que se debe conciliar. Transferencia exige un archivo de comprobante y no admite `referencia_pasarela`. No se halló soporte visible de múltiples cuentas, banco, beneficiario, número de cuenta ni versión de instrucciones congelada por pedido.

## Estados, inventario y comprobantes

```text
Pedido: PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO
        PENDIENTE o EN_PREPARACION → CANCELADO
Pago:   PENDIENTE → APROBADO
        PENDIENTE → RECHAZADO → posible nuevo registro PENDIENTE
```

Solo el ADMIN verifica pagos o cambia el estado del pedido. El pedido debe seguir pendiente al verificar, y el pago tiene que estar pendiente. Antes de entrar a preparación debe existir un pago aprobado. Aprobar el pago no avanza el pedido. `REEMBOLSADO` existe en el esquema, pero no se identificó una operación que ejecute ese reembolso en el flujo. El contrato permite cancelar antes de LISTO. La operación repone stock, pero no muestra una devolución bancaria ni cambia por sí sola el estado de un pago aprobado.

El stock de productos DETALLE se descuenta al crear el pedido, bajo bloqueo y en transacción. Rechazar el pago o reintentarlo no libera ni vuelve a descontar ese stock. No se identificó una tarea automática que expire pedidos impagados. Por ello un pendiente puede retener stock hasta una cancelación autorizada. La política de plazos, excepciones y devolución es una decisión de negocio pendiente. La concurrencia de la última unidad se comprobó en el código por el bloqueo y descuento condicionado, sin nueva ejecución concurrente en este avance.

El formulario acepta JPEG, PNG, WebP y PDF hasta 5 MB. El núcleo revisa tamaño, archivo vacío y coherencia de extensión y MIME declarado. Laravel valida el contenido con las reglas de carga y reserva el PDF para comprobantes. La descarga `GET /multimedia/{id}/archivo` exige sesión y permite al propietario y a ADMIN. El caso público solo admite rutas públicas e imágenes activas. El controlador privado usa `Cache-Control: no-store`. Los comprobantes pueden contener datos financieros personales y requieren mantener este límite. La descarga cruzada y los archivos dañados están pendientes de comprobación funcional específica en V7.

## Concurrencia, referencias y recuperación

El repositorio bloquea el pedido al registrar y rechaza otro pago pendiente o aprobado para ese pedido. En transferencia bloquea el registro del archivo, comprueba propietario, actividad y destino y rechaza su reutilización mediante `PAG_COMPROBANTE_EN_USO`. Para PASARELA, la referencia se recorta en frontend y es única cuando existe, con índice y bloqueo transaccional. Esa referencia no sirve como identidad de una transferencia bancaria.

La verificación toma bloqueos sobre pedido y pago. Una decisión terminal posterior se rechaza con `PAG_ESTADO_INVALIDO` si el pedido aún está pendiente. Las protecciones previenen duplicados de registros activos; no equivalen a una operación idempotente que devuelva la respuesta original ni detectan dos ingresos reales para el mismo pedido. Tampoco detectan el mismo comprobante vuelto a subir como otro archivo. Se deben acordar los identificadores de conciliación y el tratamiento de esos ingresos antes de imponer unicidad bancaria.

La carga del archivo y el alta del pago son solicitudes separadas. Si la segunda falla, puede quedar un archivo sin pago. Si se pierde la respuesta después de registrar, repetir puede devolver `PAG_PAGO_ACTIVO`. El checkout mantiene un reintento mientras conserva su estado, pero al salir de la confirmación el detalle de cuenta solo ofrece reintento cuando ve un pago rechazado. Un pedido vigente sin ningún pago no tiene ese camino. Además, el detalle de cuenta no presenta al cliente el comentario administrativo de rechazo en el flujo examinado.

## Evidencia y prioridades

| Esperado | Actual y evidencia | Prioridad | Responsable | Corrección propuesta |
|---|---|---|---|---|
| Recuperar un pedido pendiente cuyo pago no se registró | La cuenta condiciona el reintento a RECHAZADO; revisión de `MiPedidoDetallePage.tsx` y V6 | P1 de flujo, por reproducir de punta a punta | Frontend funcional y producto | Admitir reanudación para pedido propio pendiente sin pago activo; consultar estado tras timeout. |
| Saber dónde transferir | Búsqueda inicial de código y configuración sin fuente bancaria visible | Decisión de negocio | Producto y backend | Definir cuentas, datos visibles y cómo conservar las instrucciones aplicables a cada pedido. |
| Proteger comprobantes ajenos | Descarga privada comprueba propietario o ADMIN y limita caché; verificación por código | Seguridad, comprobación HTTP pendiente | Backend y QA | Probar visitante, dueño, cliente ajeno y ADMIN en descarga y ruta pública. |
| Evitar duplicados de registro y conciliación | Bloqueos, comprobante de un solo uso, referencia PASARELA única; sin identificación bancaria para una transferencia | P2 y decisión de negocio | Backend y producto | Verificar carreras y acordar conciliación bancaria e idempotencia de reintentos. |
| Liberar stock de impagados según política | Descuento al crear y reposición al cancelar; sin plazo automático identificado | Decisión de negocio | Producto y backend | Definir plazo y cancelación; conservar la reposición transaccional del servidor. |
| Comprender el rechazo | El comentario se guarda para transferencias y se muestra en administración, pero no en el detalle de cuenta examinado | P2 | Frontend funcional y backend | Confirmar el campo autorizado del recurso de pago y mostrarlo en cuenta. |
| Cancelar después de recibir dinero | La cancelación del pedido y el reembolso son operaciones distintas; no se encontró reembolso ejecutable | Decisión de negocio | Producto, finanzas y backend | Definir procedimiento, estados y trazabilidad antes de cambiar contratos. |

## Pruebas y siguientes pasos

Evidencia heredada de V6: Laravel, PostgreSQL y Chromium locales verificaron rechazo de transferencia con comentario, reintento del CLIENTE por referencia, aprobación, los tres avances del pedido, 403 de pedido ajeno y verificación como CLIENTE, y 400 al intentar preparación sin pago aprobado. Esa ejecución no cubre un segundo comprobante aprobado tras rechazar el primero. En este avance no se ejecutaron otra vez esos recorridos ni las carreras de dos administradores.

Pendientes de V7: transferencia aprobada de punta a punta, rechazo y nuevo comprobante, impago y reposición, referencias y comprobantes duplicados, última unidad, comparación de dos decisiones administrativas simultáneas, descarga privada cruzada, importe alterado y reintento tras respuesta perdida. No se realizaron pagos reales.

## Eventos y WebSockets

`PedidoCreado`, `PagoRegistrado`, `PagoVerificado` y `EstadoPedidoCambiado` alimentan el listener `CrearAvisos`. El registro notifica a administradores y la decisión de pago al cliente. El repositorio despacha eventos dentro de las transacciones revisadas; cualquier futura emisión externa debe esperar la confirmación. Proponer avisos mínimos en canales autorizados y recarga por API, sin montos, comprobantes ni datos bancarios. Reconexión y deduplicación quedan por diseñar antes de implementar.

El flujo permite revisión manual, pero esta auditoría parcial no acredita preparación para main. Quedan las pruebas integrales y las decisiones de negocio anteriores, además de las integraciones pendientes de V1 a V6.
