# Auditoría de pagos por transferencia bancaria

[V7.3](CONSOLIDACION-PAGOS-V7.3.md) documenta el estado vigente de integraciones, la resolución reproducible de V6 y V7.1 y los contratos propuestos para revisión.

La sección V7.2 actualiza el estado de los hallazgos y pruebas históricas de V7. Las correcciones funcionales verificadas están publicadas en V7.1 y siguen pendientes de integración.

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

El stock de productos DETALLE se descuenta al crear el pedido, bajo bloqueo y en transacción. Rechazar el pago o reintentarlo no libera ni vuelve a descontar ese stock. No se identificó una tarea automática que expire pedidos impagados. Por ello un pendiente puede retener stock hasta una cancelación autorizada. La política de plazos, excepciones y devolución es una decisión de negocio pendiente. La protección de la última unidad se verificó por HTTP con dos procesos Laravel y un producto de stock 1.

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

## Evidencia histórica de V6 y del avance inicial

Evidencia heredada de V6: Laravel, PostgreSQL y Chromium locales verificaron rechazo de transferencia con comentario, reintento del CLIENTE por referencia, aprobación, los tres avances del pedido, 403 de pedido ajeno y verificación como CLIENTE, y 400 al intentar preparación sin pago aprobado. Esa ejecución no cubre un segundo comprobante aprobado tras rechazar el primero. En este avance no se ejecutaron otra vez esos recorridos ni las carreras de dos administradores.

En el avance inicial quedaron pendientes estos casos: transferencia aprobada de punta a punta, rechazo y nuevo comprobante, impago y reposición, referencias y comprobantes duplicados, última unidad, comparación de dos decisiones administrativas simultáneas, descarga privada cruzada, importe alterado y reintento tras respuesta perdida. No se realizaron pagos reales.

## Eventos y WebSockets

`PedidoCreado`, `PagoRegistrado`, `PagoVerificado` y `EstadoPedidoCambiado` alimentan el listener `CrearAvisos`. El registro notifica a administradores y la decisión de pago al cliente. El repositorio despacha eventos dentro de las transacciones revisadas; cualquier futura emisión externa debe esperar la confirmación. Proponer avisos mínimos en canales autorizados y recarga por API, sin montos, comprobantes ni datos bancarios. Reconexión y deduplicación quedan por diseñar antes de implementar.

El avance inicial dejó abiertas las pruebas integrales, las decisiones de negocio y las integraciones de V1 a V6. Los resultados nuevos se detallan en la ejecución local V7.

## Prioridad V7 y alcance

Auditoría funcional prioritaria antes de recomendar el paso a main. Este informe continúa el avance de V7 en `4d35519` y contrasta el código base `fdef48a` con la entrega V6 `717651a`. La base y V6 se evaluaron como revisiones distintas. Los pendientes de integración siguen registrados en [Lista de salida a main](LISTA-SALIDA-A-MAIN.md).

## Rutas y responsabilidades

Todas las rutas HTTP siguientes tienen prefijo `/api/v1`. CLIENTE opera sobre pedidos propios y ADMIN sobre pedidos de la tienda, donde el endpoint lo admite.

| Operación | Ruta | Acceso e implementación |
|---|---|---|
| Crear, listar y abrir pedidos | `POST /pedidos`, `GET /pedidos`, `GET /pedidos/{id}` | CLIENTE crea y lista. CLIENTE propietario y ADMIN consultan. `PedidoController`, `CrearPedidoRequest`, `CrearPedidoDesdeCarrito`, `ListarPedidosUsuario`, `ConsultarPedido` y `PedidoRepositorioEloquent`. |
| Cargar y descargar comprobante | `POST /multimedia`, `GET /multimedia/{id}/archivo` | La carga registra al usuario autenticado. Descarga privada por propietario o ADMIN. `MultimediaController`, `SubirMultimediaRequest`, `SubirArchivoMultimedia`, `DescargarMultimedia`. |
| Registrar y consultar pago | `POST /pagos`, `GET /pedidos/{pedidoId}/pago` | CLIENTE registra. CLIENTE propietario y ADMIN consultan. `PagoController::store/show`, `RegistrarPagoRequest`, `RegistrarPago`, `ConsultarPagoPedido` y `PagoResource`. |
| Buscar y resolver pagos | `GET /admin/pagos`, `PATCH /admin/pagos/{id}/verificar` | ADMIN. `ConsultaAdminController::pagos`, `ListarPagosAdminRequest`, `PagoController::verify`, `VerificarPagoRequest` y `VerificarPagoAdmin`. |
| Operar pedido | `GET /admin/pedidos`, `PATCH /admin/pedidos/{id}/estado` | ADMIN. `PedidoController`, `ListarPedidosAdmin`, `CambiarEstadoPedidoRequest`, `CambiarEstadoPedido` y `PedidoRepositorioEloquent::cambiarEstado`. |

El registro y la revisión terminan en `PagoRepositorioEloquent::registrar` y `::verificar`, con `PagoModelo`, `ComprobantePagoModelo` y `PedidoModelo`. Los esquemas de ventas y pagos se cargan mediante migraciones en `backend/database/migrations`. Las reglas transaccionales y los estados deben contrastarse con las especificaciones 06 y 07 de `docs/04-api/specs`.

### Estados del pedido

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: Checkout consume carrito y descuenta stock
    PENDIENTE --> EN_PREPARACION: ADMIN con pago aprobado
    EN_PREPARACION --> LISTO: ADMIN
    LISTO --> ENTREGADO: ADMIN
    PENDIENTE --> CANCELADO: ADMIN repone stock
    EN_PREPARACION --> CANCELADO: ADMIN repone stock
```

`EstadosPedido::admite` limita las transiciones a las del diagrama. Los saltos, retrocesos y cambios desde `ENTREGADO` o `CANCELADO` quedan prohibidos. `ventas.pedidos.estado_pago` se sincroniza con los pagos mediante un trigger. `ventas.pedidos.estado` refleja el cumplimiento del pedido por separado.

### Estados del pago

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: CLIENTE registra contra pedido propio pendiente
    PENDIENTE --> APROBADO: ADMIN verifica y registra fecha de pago
    PENDIENTE --> RECHAZADO: ADMIN verifica
```

La revisión exige pedido y pago pendientes. Para transferencia guarda revisor, fecha y comentario de revisión en el comprobante. Después de un rechazo el registro de otro intento crea un pago distinto, con nuevo comprobante si se vuelve a usar transferencia. El esquema admite `REEMBOLSADO`; carece de transición expuesta en esta API. El SQL recalcula el estado agregado a partir de pagos aprobados y permite representar parciales. El endpoint actual exige el total exacto y bloquea otro pago activo bajo bloqueo del pedido.

### Datos para operar y recuperar el pago

- **Checkout.** `CheckoutSummary` y `OrderConfirmation` presentan el total. `PaymentMethodSelector` pide el comprobante al seleccionar transferencia y reserva el campo de referencia para PASARELA. No se encontró un origen de cuentas para transferencia en la configuración consumida por este flujo. Banco, beneficiario, tipo, número, identificación, instrucciones y alcance de edición carecen de representación operativa. Tampoco existe una instrucción histórica por pedido.
- **Cuenta.** El detalle representa estado y método a partir del pedido. El endpoint autorizado de pago ya devuelve `comprobante.comentario_revision`; hay base contractual para mostrarlo cuando el cliente consulta un rechazo. V6 conserva el requisito de pedido pendiente con pago rechazado en `useOrderPaymentRetry`. El pedido propio pendiente sin fila de pago sigue sin reanudación desde la cuenta.
- **Administración.** `AdminPaymentsPage` muestra el pedido y enlace al detalle, método, monto del pago, referencia de pasarela si existe y fechas. El detalle permite acceder al comprobante y consultar revisión, comentario y revisor. La identificación del cliente y los datos del pedido se consultan en el detalle asociado. La confirmación registra la decisión. La comprobación del abono exige consultar el movimiento real por fuera de NexoCommerce.
- **Pérdida de respuesta.** Checkout mantiene datos en memoria. Si el pedido ya se creó, el carrito puede estar vacío aunque la pantalla no reciba la respuesta. Si el pago se registró, la consulta del pedido/pago permite reconciliar el resultado. Repetir a ciegas puede dejar una carga adicional y devolver un conflicto de negocio. El archivo local se pierde al recargar la página.

### Validación y persistencia del comprobante

`SubirMultimediaRequest` valida el archivo y usa MIME inferido mediante `mimes`, con máximo de 5120 KiB. El frontend comprueba archivo vacío, extensión y MIME declarado. La detección de tipo no demuestra integridad de un PDF ni decodificación completa de una imagen. `SubirArchivoMultimedia` trata dimensiones ilegibles como nulas, genera una ruta aleatoria y persiste SHA-256. `PagoRepositorioEloquent::registrar` comprueba ID, propietario, destino y uso previo, sin comparar SHA-256. Dos cargas de los mismos bytes generan IDs distintos. No hay índice único del comprobante en el esquema revisado. La protección de un solo uso pasa por el bloqueo del registro multimedia en el repositorio. El almacenamiento usa disco local por defecto y admite SFTP configurable. Subir y asociar son operaciones independientes.

### Eventos persistidos

`CrearAvisos::pedidoCreado` escribe para cliente y administradores activos. `pagoRegistrado` escribe para administradores activos. `pagoVerificado` escribe para el cliente, tanto al aprobar como al rechazar. `estadoPedidoCambiado` escribe para el cliente. `NotificacionRepositorioEloquent::guardar` inserta una fila por destinatario. Los controles de estado evitan repetir eventos por solicitudes rechazadas, pero el listener carece de una clave de deduplicación para una eventual reentrega. Un WebSocket futuro debe publicarse después del commit, usar destinatarios autorizados, incluir un ID de evento y permitir recuperar avisos persistidos tras reconexión. Mantener fuera del mensaje archivos, referencias, montos, cuentas y motivos administrativamente sensibles.

## Matriz de seguimiento V7

| Comportamiento esperado | Comportamiento actual | Evidencia | Prioridad | Responsable | Corrección propuesta |
|---|---|---|---|---|---|
| Cliente sabe dónde pagar | Selector solo solicita evidencia | `PaymentMethodSelector` | P1 para habilitar transferencia autoservicio, con decisión de negocio | Producto y backend | Definir origen y vigencia de instrucciones por pedido. |
| Cliente retoma pedido tras fallo | Detalle habilita reintento por rechazo | `MiPedidoDetallePage`; condición equivalente en el hook V6 | P1 de recuperación | Frontend funcional | Reusar la consulta de pago para distinguir ausencia de pago activo. Regresión propuesta con pedido pendiente, respuesta de pago nula y registro desde cuenta. |
| Cliente entiende el rechazo | Comentario disponible en la API, ausente en la vista examinada | `PagoResource` y detalle de cuenta | P2 | Frontend funcional y Anthony en archivo mixto | Mostrar el motivo del intento rechazado. Regresión propuesta con comentario presente y ausente. |
| Contabilidad distingue ingreso repetido | Se evita otro registro activo, sin identidad bancaria ni conciliación | `PagoRepositorioEloquent::registrar`, `08_pagos.sql` | Decisión de negocio y dependencia backend | Producto, finanzas y backend | Acordar identificador compuesto por cuenta, banco, fecha y datos disponibles; admitir revisión de coincidencias antes de imponer unicidad. |
| Solo dueño y ADMIN descargan | Ruta privada con control de acceso | `DescargarMultimedia::privada` | Prioridad de verificación por sensibilidad financiera | Backend y QA | Conservar la regresión de aislamiento y probar descarga con el archivo real de transferencia. |
| Un comprobante válido se puede revisar | MIME y tamaño validan formato de entrada; integridad completa pendiente | `SubirMultimediaRequest`, `SubirArchivoMultimedia` | P2 | Backend | Acordar exigencia de legibilidad y probar archivos truncados. |
| Existencias vuelven a estar disponibles cuando corresponde | Descuento inmediato y restitución al cancelar; sin expiración identificada | `PedidoRepositorioEloquent` | Decisión de negocio | Producto y backend | Acordar tratamiento de pedidos impagados y liberación de cupos. |
| Cancelación pagada recibe tratamiento financiero | Pedido se cancela en estados admitidos, con reposición y pago aprobado conservado | `EstadosPedido`, `PedidoRepositorioEloquent::cambiarEstado` | Decisión de negocio y dependencia backend | Producto, finanzas y backend | Definir operación y trazabilidad de devolución antes de cambiar el contrato. |
| Una revisión administrativa gana ante dos decisiones | Bloqueos de pedido y pago; la segunda revisión observa estado terminal | `PagoRepositorioEloquent::verificar` | Verificación de concurrencia | Backend y QA | Ejecutar dos sesiones y comprobar decisión, revisor y aviso final únicos. |

El cambio funcional mínimo propuesto es recuperar pedidos pendientes sin pago y aprovechar el motivo de rechazo ya autorizado. V6 aporta hooks y diálogos reutilizables. La preparación de cambios en archivos compartidos requiere coordinar su integración con Anthony. Las decisiones sobre cuentas, vencimientos, conciliación, cancelación pagada y devoluciones preceden cualquier cambio de esas reglas.


## Primera ejecución local V7 del 7 de diciembre de 2026

Laravel del checkout de V7, PostgreSQL 16 desechable en loopback y Chrome headless con perfil temporal. Identificadores y comentarios de esta sección pertenecen a la base ficticia. Los resultados HTTP se obtuvieron contra servidores locales de Laravel. Las comprobaciones que se ejecutaron en Chromium se indican expresamente.

| Escenario | Solicitudes, respuestas y resultado |
|---|---|
| A. Transferencia aprobada | `POST /carrito/items` y `POST /pedidos` devolvieron 201. El pedido 65 inició `PENDIENTE`. `POST /multimedia` devolvió 201 y URL pública nula. `POST /pagos` devolvió 201, `PENDIENTE`. Tras el reintento del escenario B, la revisión devolvió 200 `APROBADO` y el pedido seguía `PENDIENTE`. Los tres cambios devolvieron 200 y terminaron en `ENTREGADO`. Chromium mostró «Entregado» y «Aprobado» en el detalle autenticado del cliente. |
| B. Rechazo y sustitución | `PATCH /admin/pagos/15/verificar` devolvió 200 `RECHAZADO`. La consulta del dueño devolvió el comentario ficticio. El mismo ID de comprobante devolvió 400 `PAG_COMPROBANTE_EN_USO`. Otra carga devolvió 201 y el pago 16 se creó pendiente con el nuevo ID. La revisión siguiente lo aprobó. El nuevo archivo de esta prueba tenía los mismos bytes que el anterior. |
| C. Pedido impagado y cancelación | `GET /pedidos/66/pago` devolvió 200 con `data: null`. Cancelar devolvió 200 `CANCELADO`, con estado de pago agregado `PENDIENTE`. La suite verificó stock inicial 5, stock 3 tras ordenar 2 y stock 5 al cancelar. En el ejercicio HTTP el producto partió con 6 y terminó con 5 tras una entrega y dos cancelaciones. La revisión de código no encontró expiración programada. |
| D. Duplicados y revisión concurrente | Reenviar el alta de un pago pendiente devolvió 400 `PAG_PAGO_ACTIVO`. Dos sesiones ADMIN distintas enviaron en paralelo `PATCH /admin/pagos/16/verificar` a dos procesos Laravel contra el mismo PostgreSQL. Se obtuvo un 200 `APROBADO` y un 400 `PAG_ESTADO_INVALIDO`. La consulta final devolvió un pago aprobado y SQL mostró un solo aviso `PAGO_APROBADO` para el pago 16. La suite comprobó el rechazo secuencial de referencias PASARELA repetidas, incluso tras rechazo. La API de transferencia carece de campo para la referencia bancaria. |
| E. Autorización y entradas inválidas | Pedido ajeno 403 `PED_AJENO`, comprobante ajeno 403 `MED_AJENO`, descarga por dueño 200, revisión por CLIENTE 403 `AUTH_FORBIDDEN`, preparación de impagado 400 `PED_PAGO_NO_APROBADO`, monto 4,99 para un pedido de 5,00 rechazado con 400 `PAG_MONTO_INVALIDO`. Texto declarado como PNG recibió 422 en `archivo`. La suite confirmó 401 sin token, acceso por ADMIN, ausencia de URL pública y cabecera `no-store`. |
| F. Recuperación | Se comprobó la consecuencia de repetir un alta tras commit: 400 `PAG_PAGO_ACTIVO`, con el pago previo accesible por consulta. Queda pendiente inducir pérdida real de respuesta desde Chromium y verificar recuperación de listas, estado de formulario y archivos tras recarga. |
| Cancelación con pago recibido | Pedido 67, transferencia aprobada. La cancelación devolvió 200 `CANCELADO` y la consulta devolvió 200 con pago `APROBADO`. SQL confirmó ambos estados. |

La suite dirigida de PHPUnit ejecutó 42 casos con **38 aprobados, 337 aserciones y cuatro omitidos**. Los omitidos cubren carreras de alta, referencia PASARELA, última unidad y cupo, y requieren `pcntl`, ausente en PHP para Windows. El primer intento tuvo un fallo de configuración por URL de multimedia sin definir. La repetición con una URL de loopback pasó todos los casos ejecutables. Dos carreras se ejecutaron aparte por HTTP. Dos administradores obtuvieron un 200 y un 400 al aprobar el mismo pago. Dos clientes con la última unidad en sus carritos hicieron POST /pedidos en paralelo contra procesos Laravel distintos. El primero obtuvo 201 PENDIENTE y el segundo, 400 PED_SIN_STOCK. Quedan pendientes las carreras de alta de pagos, repetición de referencias y cupo.

Las pruebas de carga ejercitaron PNG, texto inválido, límite máximo y acceso privado. Sigue pendiente una matriz con JPEG, WebP, PDF válido, archivos vacíos y formatos truncados reales, así como completar desde la interfaz el formulario, la revisión administrativa y la recuperación ante pérdida de red. No hubo transferencias reales. La evidencia heredada de V6 y la verificación posterior se detallan en sus secciones respectivas.

## Dictamen de salida

El ciclo permite registrar evidencia, revisar manualmente y completar un pedido aprobado. El flujo de transferencia autoservicio queda incompleto por la ausencia de instrucciones bancarias y de reanudación persistente de pedidos sin pago. La revisión requiere contrastar el abono real con el banco fuera del sistema. El control de acceso del comprobante superó las pruebas dirigidas. El sistema bloquea el segundo registro activo y el reúso del mismo ID de comprobante, pero acepta otra carga con los mismos bytes después de un rechazo y carece de conciliación de ingresos repetidos. Un impagado conserva el stock descontado hasta cancelación. El rechazo conserva el pedido pendiente y admite otro intento. Un ADMIN puede cancelar un pagado antes de `LISTO`; el pago aprobado permanece registrado y queda pendiente definir la devolución. V7 todavía no acredita la preparación para main.

## Continuación de V7 y criterios de implementación

Estas propuestas son independientes. Los endpoints indicados como actuales se mantienen mientras producto y el responsable del backend deciden los cambios de contrato. Las rutas propuestas son opciones de diseño.

| Propuesta | Situación y comportamiento esperado | Archivos y endpoints | Frontend, backend y datos | Pruebas, dependencias y decisiones |
|---|---|---|---|---|
| **A. Configuración e instrucciones bancarias** | El checkout pide archivo y muestra total, pero carece de instrucciones. El cliente debe poder consultar la cuenta seleccionada y las instrucciones vigentes para su pedido. | `CheckoutPage`, `PaymentMethodSelector`, `OrderConfirmation`, `ordersService`, configuración de tienda. Actual `POST /pedidos` y `GET /pedidos/{id}`. Evaluar lectura de instrucciones y edición administrativa autorizada. | Frontend carga y conserva la selección. Backend administra cuentas activas y devuelve datos permitidos. BD puede almacenar cuentas versionadas y guardar una instantánea o referencia inmutable por pedido. | Probar varias cuentas, cambio de datos tras crear pedido, control ADMIN y pedidos antiguos. Producto define quién edita, cuenta predeterminada, campos visibles y vigencia. Anthony diseña la presentación. |
| **B. Reanudar un pedido pendiente sin pago** | La cuenta ofrece reintento tras rechazo. Debe permitir registrar evidencia si el pedido propio sigue pendiente y el pago consultado es nulo. Debe refrescar estado antes de reenviar tras un fallo de red. | `MiPedidoDetallePage`, `useOrderPaymentRetry` de V6, `paymentsService`, `ordersService`, `CheckoutPage`. Reutilizar `GET /pedidos/{id}/pago`, `POST /multimedia` y `POST /pagos`. | Frontend distingue pago inexistente, activo, rechazado y error de consulta. El servidor ya valida propietario, estado y pago activo. La corrección mínima carece de cambios de BD. Recuperar un pedido cuyo identificador nunca llegó exige reconciliar el intento de checkout, en coordinación con E. | Probar respuesta nula, aprobación durante consulta, cancelación, caída tras commit, recarga y vuelta desde Mis pedidos. Producto define dónde presentar la acción y la política de métodos. Revisar integración del hook V6 y coordinar el archivo mixto con Anthony. |
| **C. Motivo de rechazo para el cliente** | El recurso autorizado devuelve el comentario del comprobante, pero el detalle de cuenta omite el motivo. Mostrar el texto del intento rechazado y un estado claro si no hay comentario. | `MiPedidoDetallePage`, `paymentsService`, tipos del recurso y `PagoResource`. Reutilizar `GET /pedidos/{id}/pago`. | Frontend carga el recurso y renderiza texto plano. Backend y BD ya suministran el dato si se acuerda que es comunicable. Separar motivo público y nota interna requeriría un cambio posterior. | Regresión con comentario, sin comentario, carga fallida, intento posterior y acceso ajeno. Producto acuerda si el comentario vigente es apto para clientes y si debe conservarse el historial visible. Anthony define presentación y estado. |
| **D. Expiración y stock** | El pedido sin pago retiene stock hasta cancelación. Tras el plazo aprobado, la expiración debe resolver el pedido y devolver existencias una sola vez. | `CambiarEstadoPedido`, `EstadosPedido`, `PedidoRepositorioEloquent`, scheduler y esquema de ventas. Reaprovechar la transición y reposición actuales cuando el contrato lo permita. `GET /pedidos/{id}` expone el resultado al cliente. | Frontend muestra vigencia y estado. Backend programa un proceso que bloquea pedido y comprueba pago en la misma transacción que la reposición. BD podría almacenar vencimiento y motivo, con un índice de búsqueda. Definir compatibilidad para pedidos existentes. | Probar doble ejecución, carrera con alta y aprobación, reintento, restitución exacta, cupo y notificación. Producto decide horas, excepciones, estados elegibles, zona horaria y qué hacer con un abono tardío. |
| **E. Duplicados e idempotencia** | Un pedido admite un pago activo por API y cada archivo tiene un ID de un solo uso. Repetir tras commit produce error y otra carga de los mismos bytes queda habilitada. Definir idempotencia de solicitudes aparte de coincidencias de ingresos bancarios. | `CheckoutPage`, `paymentsService`, `ordersService`, `RegistrarPagoRequest`, `PedidoRepositorioEloquent`, `PagoRepositorioEloquent`, `SubirArchivoMultimedia` y esquemas 06/08. Evaluar clave de idempotencia para `POST /pedidos` y `POST /pagos`. | Frontend mantiene identificador de intento hasta reconciliar. Backend vincula clave a usuario, operación y huella del payload, y reusa resultado ante repetición compatible. BD puede imponer unicidad de esa clave y registrar resultado dentro de la transacción. El SHA-256 ya disponible sirve como señal de revisión. La detección de ingresos exige datos bancarios de conciliación acordados. | Probar solicitudes paralelas, respuesta descartada, reenvío con payload distinto, ámbito por usuario, expiración y mismo SHA-256 con nuevo ID. Producto y finanzas deciden qué coincidencias bloquean, cuáles se revisan y cómo se identifican ingresos entre bancos, cuentas y fechas. |
| **F. Cancelación pagada y devolución** | El ADMIN puede cancelar antes de `LISTO`, con stock repuesto y pago aprobado conservado. El reembolso requiere trazabilidad y separación del estado operativo del pedido. | `AdminOrderDetailPage`, `useAdminOrderDetail`, `CambiarEstadoPedido`, repositorios de pedido/pago y esquema 08. Actual `PATCH /admin/pedidos/{id}/estado`. Evaluar una operación administrativa de devolución tras acordar reglas. | Frontend presenta cancelación y situación financiera. Backend aplica permisos y trazabilidad a la devolución. BD podría almacenar monto, actor, referencia y estado de devolución. El estado `REEMBOLSADO` ya existe sin transición expuesta. | Probar carrera con preparación, devolución repetida, cancelación pagada, fallo del proceso y avisos. Finanzas define autorización, plazos, devolución total o parcial y registro del movimiento externo. |

### Orden de entrega y archivos compartidos

1. **B y C.** Recuperación y motivo usando contratos vigentes, con regresiones de servicio, hook y recorrido. Coordinar `MiPedidoDetallePage` y `CheckoutPage` antes de tocarlos.
2. **A.** Definir reglas e instantánea con producto y backend, después entregar datos y presentación. Anthony conserva instrucciones, formularios, estados y UI/UX.
3. **E.** Implementar idempotencia técnica primero cuando se apruebe el contrato. Tramitar conciliación e identidad bancaria con finanzas como decisión independiente.
4. **D y F.** Implementar políticas solo tras autorización del responsable del backend y acuerdo sobre plazo, inventario, cancelación y devolución.

El equipo funcional lleva validadores, hooks, servicios, estados, integración, seguridad, pruebas y WebSockets. En `feat/desarrollo`, el PR #47 de Anthony añadió `CheckoutSummary.test.tsx` y `OrderConfirmation.test.tsx` en `5fdb6d1`. Las comprobaciones de esta auditoría ejercitan Laravel y los fallos de red reales del navegador para complementar esa cobertura. Los tests de Anthony y los componentes visuales se conservan. Coordinar con Anthony cualquier futuro cambio que combine presentación y lógica.

### Integraciones consultadas en GitHub

| Entrega | Estado verificado el 7 de diciembre de 2026 | Disposición |
|---|---|---|
| [#41 V1](https://github.com/AnThony69x/NexoCommerce/pull/41) | Abierto hacia `feat/desarrollo`, fusionable, dos checks React/TypeScript/Vite en verde, sin revisiones formales registradas | Pendiente de aprobación formal. |
| [#42 V2](https://github.com/AnThony69x/NexoCommerce/pull/42) | Abierto hacia `feat/desarrollo`, fusionable, dos checks React/TypeScript/Vite en verde, sin revisiones formales registradas | Pendiente de aprobación formal. |
| [#43 V3](https://github.com/AnThony69x/NexoCommerce/pull/43) | Abierto hacia `feat/desarrollo`, fusionable, dos checks React/TypeScript/Vite en verde, sin revisiones formales registradas | Bloqueado por el TypeError de reactivación de Publicaciones hasta resolución o acuerdo explícito. |
| V4 `f0f407b` | Rama remota sin PR asociado. Cuatro commits por delante y 14 por detrás de desarrollo | Pendiente de preparar y validar integración. |
| V5 `78b9d89` | Rama remota sin PR asociado. Un commit por delante y siete por detrás | Pendiente de preparar y validar integración. |
| V6 `717651a` | Rama remota sin PR asociado. Un commit por delante y siete por detrás | Pendiente de preparar y validar integración. |

### Verificación complementaria de Laravel

- **Alta concurrente de transferencia.** Dos procesos Laravel contra PostgreSQL recibieron `POST /pagos` para el mismo pedido con dos IDs de archivo. Se obtuvo 201 `PENDIENTE` y 400 `PAG_PAGO_ACTIVO`. Reutilizar el ID ganador en otro pedido devolvió 400 `PAG_COMPROBANTE_EN_USO`.
- **Referencia PASARELA.** Dos altas simultáneas sobre pedidos diferentes con la misma referencia, una rodeada de espacios, devolvieron 201 y 400 `PAG_REFERENCIA_DUPLICADA`. La regla corresponde a PASARELA.
- **Mismo contenido.** Tras rechazar el primer pago, se subieron los mismos bytes con otro ID y se obtuvo 201 `PENDIENTE`.
- **Integridad de archivos.** Carga vacía y texto declarado como PNG devolvieron 422. Un PNG cortado a 33 bytes y un PDF con cabecera reconocible pero sin estructura devolvieron 201. Es un defecto de legibilidad comprobado, P2 y dependencia backend. La validación identifica el tipo y el controlador almacena el binario aun con estructura incompleta. Propuesta de regresión para `SubirMultimediaRequest` y `SubirArchivoMultimedia`: rechazar ejemplos truncados y conservar formatos válidos admitidos. La matriz completa de JPEG, WebP y PDF válido queda pendiente.
- Los resultados de la ejecución anterior siguen vigentes: 38 PHPUnit aprobados, 337 aserciones y cuatro casos omitidos por falta de `pcntl`. Las comprobaciones complementarias por HTTP aportan evidencia separada.

### Verificación complementaria en Chromium

Se usó el checkout real con carrito ficticio, datos de retiro y un PNG sintético. Chrome DevTools descartó a propósito la respuesta HTTP 201 después de que Laravel confirmara cada operación. La consulta posterior usó la misma cuenta de cliente.

| Escenario | Resultado observado |
|---|---|
| Checkout normal | La pantalla confirmó el pedido y mostró el pago pendiente de revisión. La API devolvió el pago en `PENDIENTE`. |
| Pérdida de respuesta de `POST /pedidos` | Checkout mostró «No pudimos confirmar tu pedido». El pedido ya existía y aparecía en la consulta de pedidos. La respuesta de `GET /pedidos/{id}/pago` contenía `data: null`. Al abrir el detalle en Chromium no había acción para registrar el comprobante. |
| Pérdida de respuesta de `POST /pagos` | Checkout mostró que no pudo registrar el pago, aunque la consulta devolvió un pago pendiente. El reintento de la interfaz recibió `PAG_PAGO_ACTIVO`. La consulta conservó el ID original. |
| Motivo de rechazo | La revisión administrativa por API guardó el comentario. La cuenta en Chromium mostró el rechazo y la opción de registrar otro pago. El motivo seguía ausente en la pantalla pese a estar presente en el recurso autorizado. |

Pendiente de verificación adicional: matriz completa de formatos válidos, carrera de cupos de producción y recorrido del diálogo de revisión administrativo en Chromium. Las acciones administrativas de estos escenarios se ejercitaron por HTTP. La recuperación del pedido sin pago y la reconciliación tras respuesta perdida ya están reproducidas como brechas del frontend. Las propuestas B y E indican cómo cubrirlas.

## V7.2 — Estado de implementación e integración

La auditoría original y sus ejecuciones se conservan como evidencia histórica. La recuperación y la visualización del motivo ya se corrigieron en [V7.1](https://github.com/AnThony69x/NexoCommerce/commit/4d746c302cafc9b3706411aee3091d7d9db32db5), con 383 pruebas de Vitest aprobadas y [CI por push satisfactorio](https://github.com/AnThony69x/NexoCommerce/actions/runs/47768881638). La corrección sigue en su rama funcional, pendiente de integración.

| Hallazgo de V7 | Estado tras V7.1 |
|---|---|
| Pedido pendiente sin pago irrecuperable en cuenta | Corregido en V7.1. El cliente puede registrar el primer pago sobre el pedido propio existente, con su importe y sin otro descuento de inventario. |
| Motivo de rechazo invisible | Corregido en V7.1. Se lee el comentario del comprobante rechazado y se muestra como texto, con reintento disponible cuando corresponde. |
| Pérdida de respuesta de un pago | Mitigada en V7.1. El cliente consulta el estado real y evita repetir si ya existe pago activo. Si la lectura tampoco responde, el resultado permanece incierto. |
| Pérdida de respuesta al crear el pedido | Mitigada en V7.1. Checkout dirige a Mis pedidos y evita reenviar desde la sesión actual. La identificación y repetición inequívocas requieren idempotencia en backend. |
| Falta de destino bancario y aceptación de archivos truncados | Pendientes de decisión y cambios de backend. La matriz V7.2 amplía la evidencia sobre archivos. |

### Compatibilidad V6 y V7.1

Combinación local temporal de `4d746c3` sobre desarrollo `7466a2d` con V6 `717651a`. Hubo tres conflictos en `useOrderPaymentRetry.ts`, sus pruebas y `MiPedidoDetallePage.tsx`. Se usó la lógica de V7.1 como implementación única y se conservaron de V6 el filtro de IDs válidos, los mensajes seguros, el foco del campo inválido y el bloqueo del formulario durante el envío. La regresión de rechazo posterior y conservación de la referencia ante 422 se adaptó al contrato de V7.1. Los cambios administrativos de V6 entraron en la combinación sin conflicto y checkout conservó la resincronización de V7.1.

La primera ejecución dio 385 casos aprobados y un fallo de prueba por esperar el mensaje interno de un pedido ajeno. Se ajustó el caso al mensaje seguro de V6, conservando la comprobación de que la consulta de pago y el formulario quedan bloqueados. La comprobación final de la combinación dio **387 pruebas aprobadas en 57 archivos**, TypeScript y build correctos, y lint con cuatro avisos en archivos administrativos y cero errores. Chromium verificó aprobación y rechazo desde el diálogo de V6 con persistencia del comentario, y lectura del motivo, estados y registro del primer pago desde la cuenta de V7.1. El merge temporal se descartó después de verificarlo. Para una integración futura, reproducir esta resolución y su regresión, con una sola copia del hook.

### Estado de integraciones consultado

| Entrega | GitHub y disposición |
|---|---|
| [#41](https://github.com/AnThony69x/NexoCommerce/pull/41) y [#42](https://github.com/AnThony69x/NexoCommerce/pull/42) | Abiertos, dos checks en verde por PR y sin revisión formal registrada. |
| [#43](https://github.com/AnThony69x/NexoCommerce/pull/43) | Abierto, dos checks en verde y sin revisión formal. Sigue bloqueado por el TypeError de reactivación de Publicaciones. |
| V4 `f0f407b` | Sin PR. Cuatro commits propios y 14 de desarrollo por incorporar. |
| V5 `78b9d89` y V6 `717651a` | Sin PR. Cada rama tiene un commit propio y siete de desarrollo por incorporar. V6 requiere la resolución descrita al combinarse con V7.1. |
| V7 y V7.1 | Ramas de auditoría y recuperación publicadas, sin PR. V7.1 tiene CI satisfactorio. |
| Entregas de Anthony | Desarrollo en `7466a2d`. [#47](https://github.com/AnThony69x/NexoCommerce/pull/47) incorporó pruebas de tienda y checkout, y [#48](https://github.com/AnThony69x/NexoCommerce/pull/48) incorporó el reparto por especialidad. Ambos están fusionados, con aprobación y checks verdes. La revisión de los commits recientes incluye también el cambio visual de beneficios y la auditoría visual. |

## Configuración de cuentas e instrucciones bancarias

### Capacidades existentes

| Capa | Capacidad verificada |
|---|---|
| API pública | `GET /api/v1/tienda/configuracion` usa `ConfiguracionTiendaController::mostrar` y `ConfiguracionTiendaResource`. Devuelve identidad visual, contactos, dirección y estado. |
| API administrativa | `PUT /api/v1/admin/tienda/configuracion` está en el grupo ADMIN. `ActualizarConfiguracionTiendaRequest`, el DTO, el caso de uso y el recurso manejan la configuración visible de la tienda. Carecen de campos bancarios. |
| Persistencia | `ConfiguracionTiendaModelo`, `ConfiguracionTiendaRepositorioEloquent` y la migración `0001_01_02_000004_esquema_03_tienda.php` usan `03_tienda.sql`. Hay una configuración activa por instalación y una regla de horas de revisión de comprobante. Ese plazo corresponde a revisión y no define el vencimiento de una transferencia. El esquema de pagos tampoco conserva cuentas o instantáneas. |
| Servidor | La revisión de código, configuración, migraciones y contratos versionados no encontró una fuente bancaria consumida por el flujo. Los mecanismos de configuración de Laravel pueden alojar una lista en una primera etapa con autorización. El cliente solo podría leerla mediante un contrato acordado. |
| Frontend | `AdminStoreConfigPage`, `StoreConfigForm` y `adminService` editan la configuración actual. `CheckoutPage`, `PaymentMethodSelector`, `OrderConfirmation` y `MiPedidoDetallePage` reutilizan los servicios actuales de pedido, pago y comprobante. El contrato vigente proporciona monto y estado. Banco, beneficiario, cuenta e instrucciones carecen de representación. |

La infraestructura de lectura, formularios y permisos es reutilizable. Los contratos actuales carecen de un canal estructurado para publicar instrucciones y de un vínculo histórico con un pedido. Los campos de contacto y marca se usan para otros fines y conservarían su significado.

### Alternativas para revisión

| Alternativa | Operación y cambios | Ventajas | Costes y controles |
|---|---|---|---|
| **A. Configuración fija en backend** | Lista estructurada con identificador estable, banco, titular, tipo, número como cadena, identificación opcional, texto de instrucciones, estado y orden. Cambios mediante configuración de entorno respaldada por despliegue. Definir una lectura autorizada y una clave de versión o instantánea al crear el pedido. | Superficie operativa pequeña y sin editor nuevo. Acceso de escritura limitado a quienes administran el despliegue. | Cada modificación depende de despliegue y validación operativa. Una lista de entorno mutable por sí sola no conserva instrucciones históricas. El dato que llega al navegador debe limitarse a lo necesario para transferir. |
| **B. Cuentas administrables** | Tabla con ID, estado, orden y versiones inmutables. Permisos de finanzas o ADMIN según decisión. Pantalla para alta, edición y desactivación, con auditoría de actor y fecha. Extender los contratos existentes o definir los recursos en SDD antes de nombrar endpoints. | Rotación y varias cuentas sin despliegue. Historial, control de permisos y trazabilidad operativa. | Mayor coste de implementación, soporte y pruebas. Requiere control contra ediciones concurrentes, confirmación y auditoría de cambios sensibles. Desactivar debe impedir nuevas selecciones conservando la versión asociada a pedidos históricos. |

Propuesta de persistencia común. Guardar una versión inmutable o instantánea de datos de transferencia asociados al pedido cuando se confirme la selección. Una edición crea otra versión, incluyendo titular, instrucciones y cuenta. Una desactivación retira la versión de nuevas selecciones. Un pedido antiguo sigue mostrando su versión y puede recibir un aviso si producto define una cuenta retirada que ya no debe aceptar abonos. Esa excepción exige una reasignación explícita y auditable. Para pedidos previos a la funcionalidad se necesita decidir una migración o un flujo guiado de selección. Mantener entre servidor y navegador solo los datos necesarios para transferir. Evitar cuentas, identificación y documentos en logs, eventos, analítica y cachés públicas. Nunca almacenar credenciales bancarias en esta funcionalidad.

### Integración funcional compartida

1. Acordar cuándo se selecciona la cuenta y cuándo se crea el pedido. Si la transferencia se hace tras crear el pedido, mostrar el importe persistido y su referencia al confirmar. La política de reserva y plazos sigue siendo una decisión de producto.
2. Mantener una única lectura y representación tipada de instrucciones. Checkout consulta opciones habilitadas para pedidos nuevos. La confirmación y Mis pedidos cargan la misma información persistida y autorizada para ese pedido. El frontend separa estado de consulta, ausencia de instrucciones y opciones activas.
3. Mostrar importe exacto y moneda del pedido, banco, titular, tipo y número de cuenta, identificación solo cuando sea necesaria, instrucciones y número de pedido. Etiquetar por separado la posible referencia de transacción bancaria. La referencia del pedido sirve para identificar la compra y `referencia_pasarela` sigue reservada a PASARELA.
4. Reusar el selector de archivo y la recuperación de V7.1 con `GET /pedidos/{id}/pago`, `POST /multimedia` y `POST /pagos`. Mostrar el estado devuelto por la API. Anthony define layout, copiado de datos, accesibilidad, avisos y estados. Coordinar esos componentes mixtos antes de modificar su presentación.

Pruebas propuestas. Múltiples cuentas y orden estable, rol autorizado para editar, ausencia de datos privados en API pública, cambio de titular o cuenta después de crear el pedido, desactivación y conservación histórica, pedido previo a la funcionalidad, fallo de lectura y coherencia entre confirmación y reanudación. Producto debe acordar número de cuentas, beneficiarios admitidos, visibilidad de identificación y canal operativo para cambios urgentes.

## Idempotencia de creación y registro

- **Clave y alcance.** Proponer una clave opaca aleatoria por intención y operación en `POST /api/v1/pedidos` y `POST /api/v1/pagos`, enviada en un encabezado acordado. El servidor delimita por usuario autenticado y operación. El cliente conserva la clave localmente mientras el resultado sea incierto. Una edición material de un intento ya confirmado o un nuevo intento tras rechazo recibe otra clave.
- **Huella de la intención.** Persistir SHA-256 de la representación canónica de los campos aceptados y normalizados. Para pago incluir ID de pedido, método, importe y referencia o ID multimedia según contrato. Para pedido vincular la clave a la operación contra el carrito usado al iniciar. Al repetir una clave ya confirmada, consultar primero su registro para poder recuperar un pedido aunque el carrito se haya vaciado con el commit original. Una clave con payload distinto recibe un conflicto explícito propuesto, con código y estado a acordar.
- **Concurrencia y transacción.** Una restricción única por usuario, operación y clave hace que una solicitud sea propietaria de la ejecución. La mutación y el resultado persistido se confirman atómicamente con el pedido o pago. Una repetición concurrente debe esperar el desenlace o responder con un estado de procesamiento reintentable definido en el contrato. No se ejecuta una segunda mutación. Rollback revierte también el marcador de éxito. Mantener las reglas y bloqueos de stock, cupo y pago activo existentes.
- **Resultado y vigencia.** Conservar código HTTP, ID y respuesta original mínima no sensible o una representación estable equivalente acordada. La repetición con la misma identidad y huella devuelve el resultado confirmado. Acordar TTL, estado de errores no persistidos y tratamiento de claves vencidas. El sistema debe evitar que purgar una clave convierta un reenvío tardío en otro pedido. Puede conservar un marcador con vigencia mayor y exigir una intención explícitamente nueva.
- **Carga del comprobante.** Hoy `POST /multimedia` precede a `POST /pagos`. Conservar el ID de carga confirmado para repetir el pago con el mismo payload. Si también se pierde la respuesta de carga, acordar idempotencia de multimedia o una operación de carga y registro asociada. Mantener separado el control de bytes repetidos y la conciliación de dos abonos bancarios reales.
- **Regresiones.** Misma clave y payload en paralelo, misma clave con payload distinto, distintos usuarios y operaciones, pérdida de respuesta tras commit, desconexión antes de ejecutar, reinicio de proceso, rollback, vencimiento, reenvío después de vaciar carrito, archivo ya asociado y ausencia de duplicados en pagos, pedidos, eventos, avisos y stock.

La propuesta requiere autorización y cambios de SDD, OpenAPI, Laravel y PostgreSQL. La consulta de V7.1 sigue siendo una mitigación para los recursos que el cliente ya puede identificar. El backend es quien puede garantizar una sola mutación.

## Comprobantes — matriz y validación

V7.2 ejecutó la matriz en Laravel local mediante `POST /api/v1/multimedia`, destino `comprobantes`, con imágenes generadas por Chromium y un PDF sintético con tabla de referencias, catálogo, árbol de páginas y cierre.

| Caso | Esperado en propuesta | HTTP obtenido | Evaluación |
|---|---|---|---|
| JPEG, PNG, WebP y PDF válidos | Aceptar | 201 en cada formato | Aprobados. |
| Texto declarado PNG, archivo ausente, archivo vacío y PDF que excede 5 MiB | Rechazar | 422 en cada caso | Aprobados. |
| PNG cortado a 33 bytes y PDF con cabecera sin estructura | Rechazar | 201 en ambos | Defectos previos reproducidos. |
| JPEG cortado a 32 bytes y WebP cortado a 24 bytes | Rechazar | 201 en ambos | Defectos de integridad adicionales comprobados. |
| PNG declarado JPEG y nombrado con extensión JPG | Exigir coherencia o normalizar explícitamente | 201, MIME persistido `image/png` | Discrepancia observada. Decisión contractual sobre rechazo o corrección de nombre. |

Causa. `SubirMultimediaRequest::rules` valida obligatoriedad, archivo, tipo inferido con `mimes` y tamaño. `after` acota PDF al destino de comprobantes. `MultimediaController::store` toma la extensión del nombre del cliente y el MIME detectado. `SubirArchivoMultimedia::execute` almacena el binario y calcula SHA-256. `getimagesizefromstring` se usa para dimensiones y permite continuar aunque no las obtenga. La combinación reconoce cabeceras sin comprobar decodificación completa ni estructura del PDF. Prioridad P2 funcional y dependencia del backend.

Propuesta. Mantener tamaño y MIME como filtros. Validar decodificación completa de JPEG, PNG y WebP con límites de píxeles, memoria y tiempo. Tratar truncamiento y errores de decodificación como inválidos. Validar PDF con parser mantenido, límites de páginas y recursos, y comprobar estructura y lectura efectiva sin ejecutar contenido activo. Acordar cómo tratar PDF cifrados, adjuntos incrustados y documentos que el parser puede reparar. Ejecutar antes de guardar o en cuarentena con promoción tras éxito. Derivar la extensión almacenada del formato validado o rechazar discrepancias conforme al contrato, y conservar los controles de descarga autorizada. Probar archivos válidos, signos de truncamiento, mezcla de tipo/extensión, archivos grandes, bytes vacíos y ausencia de persistencia al rechazar. El estado de legibilidad del archivo no acredita un movimiento bancario.

### Cierre de pruebas V7.2

- **Aprobadas.** Carrera de cupos mediante dos procesos Laravel y dos clientes ficticios. Con capacidad máxima 1, ambos carritos devolvieron 201. Los pedidos devolvieron un 201 `PENDIENTE` y un 400 `PED_SIN_CAPACIDAD`. PostgreSQL confirmó un único pedido de torta. Ambos diálogos administrativos se aprobaron en Chromium, con persistencia verificada por API. También pasó el recorrido combinado de motivo de rechazo, estado aprobado sin reintento y primer pago sobre un pedido pendiente sin pago.
- **Fallidas según el resultado esperado.** Cuatro comprobantes truncados obtuvieron 201. La discrepancia extensión/MIME obtuvo 201 y requiere decidir si se rechaza o se normaliza. La matriz distingue esos resultados de los formatos válidos.
- **Omitidas.** Los cuatro PHPUnit de concurrencia del historial siguen omitidos por falta de `pcntl` en Windows. La carrera HTTP de cupo es evidencia independiente. La combinación temporal no ejecuta CI remoto.
- **Pendientes.** Validar límites y política de PDF con backend, aprobar contratos bancarios e idempotencia, decidir manejo de cuentas retiradas y ejecutar las regresiones del contrato que se apruebe. No se hicieron pagos reales.
