# V7.3 — Consolidación de entregas y propuestas para backend

Corte de verificación del 7 de diciembre de 2026. La base de desarrollo sigue en `7466a2d`. El comportamiento comprobado se conserva en la [auditoría de transferencias](AUDITORIA-PAGOS-TRANSFERENCIA.md) y en [V7.1](https://github.com/AnThony69x/NexoCommerce/blob/4d746c302cafc9b3706411aee3091d7d9db32db5/docs/frontend/RECUPERACION-PAGOS-V7.1.md). Esta entrega documenta decisiones y estrategias de integración. Los contratos que siguen son propuestas para revisión.

## Integraciones

| Entrega | Estado real | Próximo paso y responsable |
|---|---|---|
| [#41 · Autenticación y perfil](https://github.com/AnThony69x/NexoCommerce/pull/41), `27e2605` | Abierto hacia desarrollo, GitHub lo considera fusionable, 2 checks verdes, sin revisiones formales. | Revisor funcional debe dar aprobación formal. El autor integra después de confirmarla en la rama final. |
| [#42 · Productos y categorías](https://github.com/AnThony69x/NexoCommerce/pull/42), `20cfac4` | Abierto hacia desarrollo, GitHub lo considera fusionable, 2 checks verdes, sin revisiones formales. | Revisión funcional y aprobación. Volver a contrastar con desarrollo después de integrar dependencias aprobadas. |
| [#43 · Publicaciones y producción](https://github.com/AnThony69x/NexoCommerce/pull/43), `b57ce80` | Abierto, GitHub lo considera fusionable, 2 checks verdes, sin revisiones formales. **Bloqueo P1** por el TypeError de reactivación de Publicaciones previamente registrado. | Autor y QA deben corregir o acordar explícitamente el tratamiento y verificar la regresión. |
| V4 `f0f407b` | Sin PR, CI verde en su tip, 4 commits propios y 14 de desarrollo por incorporar. `git merge-tree` muestra conflicto en `docs/frontend/README-admin.md`. | Autor debe reconciliar la documentación y revalidar V4 sobre la base que finalmente se apruebe. |
| V5 `78b9d89` | Sin PR, CI verde en su tip, 1 commit propio y 7 de desarrollo por incorporar. Fusión individual con desarrollo limpia en la simulación. | Revisar su hook, cobertura y contrato de multimedia después de resolver la base aprobada. |
| V6 `717651a` | Sin PR, CI verde en su tip, 1 commit propio y 7 de desarrollo por incorporar. Fusión individual con desarrollo limpia. Tiene tres conflictos si se combina con V7.1. | Revisar la entrega administrativa de forma independiente y aplicar la estrategia de compatibilidad al integrar la segunda rama aprobada. |
| V7 documental `ccd757b` y V7.1 `4d746c3` | Publicadas sin PR. CI verde en ambas. Simulaciones individuales con desarrollo limpias. V7.1 está un commit por delante, con 383 pruebas aprobadas. | Mantener revisiones separadas. Revisar Compare antes de abrir PR. V7.1 puede adoptarse sin esperar cambios del backend. |
| Anthony, [#44](https://github.com/AnThony69x/NexoCommerce/pull/44), [#47](https://github.com/AnThony69x/NexoCommerce/pull/47), [#48](https://github.com/AnThony69x/NexoCommerce/pull/48) | Fusionados en desarrollo con aprobación registrada y dos checks verdes cada uno. Cubren la franja de beneficios, pruebas de tienda y checkout, y el reparto por especialidad con auditoría visual. No se detectaron commits posteriores de Anthony en desarrollo. | Preservar sus entregas y coordinar futuras ediciones de presentación. |
| [#26](https://github.com/AnThony69x/NexoCommerce/pull/26) y [#34](https://github.com/AnThony69x/NexoCommerce/pull/34) | Abiertos hacia main, fusionables según GitHub, con checks verdes, sin aprobación formal registrada. El primero es de autenticación y el segundo de infraestructura. | Consultar al autor de #26 sobre solapamiento con V1 y al de #34 sobre alcance y despliegue. Quedan fuera de la integración V7. |

Las simulaciones verifican conflictos de texto en las referencias actuales. Los checks de una rama divergente acreditan su propio commit. El autor debe revalidar CI y aprobación sobre el PR final. V7.3 no integra ni abre PR.

## Resolución reproducible V6 y V7.1

| Archivo | Causa | Resolución y comportamiento preservado | Evidencia de V7.2 |
|---|---|---|---|
| `frontend-web/src/hooks/useOrderPaymentRetry.ts` | Alta independiente del mismo hook. V6 juzga elegibilidad por el resumen del pedido. V7.1 consulta el pago autorizado y admite primer registro. | Conservar la implementación de V7.1. Distingue consulta pendiente, pago ausente y rechazo, usa el total persistido y evita reenvíos con pago activo. Presenta el estado confirmado cuando se pierde la respuesta. | Pruebas del hook y del servicio de pagos, más primer pago desde cuenta en Chromium. |
| `frontend-web/src/hooks/useOrderPaymentRetry.test.tsx` | Ambas ramas añaden pruebas con firmas y mocks distintos. | Mantener los casos de V7.1. Adaptar la regresión de V6 para preservar referencia ante 422 y volver a intentar con un rechazo nuevo. Afirmar que se usa el ID del rechazo actual y que el texto interno queda fuera de la interfaz. | Regresiones del hook en la suite combinada. |
| `frontend-web/src/pages/orders/MiPedidoDetallePage.tsx` | V6 reorganiza presentación de errores y foco. V7.1 cambia lectura de pago y elegibilidad. | Partir de V7.1 y conservar de V6 validación de ID, mensajes del catálogo, foco del campo inválido y controles deshabilitados durante el envío. Ajustar la prueba adyacente del 403 para verificar el mensaje seguro y la ausencia de consulta o acción de pago. | Pruebas del detalle y del checkout, más motivo e intento desde cuenta y revisión administrativa en Chromium. |

La combinación previa aprobó 387 pruebas en 57 archivos, TypeScript y build. Lint dejó cuatro avisos y cero errores. Los cambios de administración de V6 entraron sin conflicto. V7.3 reconstruyó únicamente la resolución y comprobó el parche. Los commits funcionales y los contratos se mantuvieron, por lo que se conserva la evidencia de V7.2.

### Procedimiento en un checkout temporal limpio

Descarga el [parche de resolución](RESOLUCION-V6-V7.1.patch) a un archivo local. Ejecuta desde la raíz del checkout temporal. Se espera que el merge se detenga en los tres conflictos de la tabla. Los comandos `--ours` asumen la dirección indicada y el parche solo es aplicable a los SHA verificados.

```powershell
git switch --detach 4d746c302cafc9b3706411aee3091d7d9db32db5
git merge --no-commit --no-ff 717651a3db45fb60ac5b4d18421600d54ad6138b
git diff --name-only --diff-filter=U

$rutas = @(
  'frontend-web/src/hooks/useOrderPaymentRetry.ts'
  'frontend-web/src/hooks/useOrderPaymentRetry.test.tsx'
  'frontend-web/src/pages/orders/MiPedidoDetallePage.tsx'
)
git checkout --ours -- $rutas
git add -- $rutas
git apply --check --index 'C:/ruta/RESOLUCION-V6-V7.1.patch'
git apply --index 'C:/ruta/RESOLUCION-V6-V7.1.patch'
git diff --cached --check
git diff --name-only --diff-filter=U
```

La última lista debe quedar vacía. El parche se aplica después de recuperar los tres archivos de V7.1 y añade exclusivamente los ajustes y regresiones de compatibilidad. Para otra base, revisar el diff y ejecutar TypeScript, lint, suite y build. Mientras el checkout sea temporal, descartar al acabar con `git merge --abort`. El cambio solo se trasladará a la integración real con las aprobaciones requeridas.

## Contrato propuesto para instrucciones bancarias

La configuración actual expone marca y contacto mediante `GET /api/v1/tienda/configuracion` y la edita mediante `PUT /api/v1/admin/tienda/configuracion`. El contrato del pedido proporciona monto y estado, y el de pagos conserva método y comprobante. Se reutilizan identidad del pedido, autorización de dueño, importe persistido y recursos de pago. Las cuentas se modelarían como entidad propia. El recurso público de configuración conserva su propósito y alcance.

| Entidad propuesta | Campos y restricciones |
|---|---|
| `cuenta_bancaria` | ID estable, estado `ACTIVA` o `INACTIVA`, orden no negativo, referencia a versión vigente, fechas de alta y actualización. Orden por prioridad e ID como desempate. Sin borrado físico de cuentas referenciadas. |
| `cuenta_bancaria_version` | ID, cuenta, versión positiva y única por cuenta, banco, titular, tipo de catálogo acordado, número como texto para conservar ceros, identificación opcional de beneficiario, instrucciones de texto plano, autor y fecha. Validar longitud y sintaxis según país y banco acordados. Toda edición de datos de pago crea una versión inmutable. Una FK compuesta asegura que la versión vigente pertenece a su cuenta. |
| `pedido_instruccion_transferencia` | Un vínculo por pedido, FK a detalle de versión inmutable, fecha, actor y motivo de selección inicial o cambio. Una reasignación excepcional requiere conservar la asignación anterior en el historial. Usar total, moneda y referencia del pedido desde los recursos existentes. |

Si se elige **configuración fija**, el despliegue puede cargar una lista validada y reconciliar versiones de forma idempotente. La asociación al pedido y su historial siguen siendo persistentes. Si el equipo elige **cuentas administrables**, se habilitan las operaciones sobre la misma entidad y el control de escritura pasa a usuarios autorizados. El editor deberá detectar modificaciones concurrentes con una versión esperada o `If-Match` y responder conflicto si quedó desactualizado.

### Endpoints propuestos, sujetos a revisión SDD y OpenAPI

| Operación propuesta | Acceso y resultado |
|---|---|
| `GET /api/v1/admin/cuentas-bancarias` y `GET /api/v1/admin/cuentas-bancarias/{id}` | ADMIN autorizado para gestión bancaria. Listado con estado, orden y número enmascarado. El detalle completo se reserva al permiso que necesite editarlo. El alcance exacto se acuerda con backend. |
| `POST /api/v1/admin/cuentas-bancarias` y `PATCH /api/v1/admin/cuentas-bancarias/{id}` | Alta y edición, incluyendo estado y orden. El backend valida y audita actor, fecha, cuenta, versiones y tipo de cambio sin volcar el dato bancario completo a logs. El permiso de edición se verifica en servidor. Si se aprueba configuración fija, estas rutas no son necesarias. |
| `GET /api/v1/transferencias/cuentas` | Cliente autenticado elegible. Opciones activas con alias, banco, tipo y versión seleccionable, sin publicar el número completo en una lista general. Las opciones sirven para seleccionar antes de confirmar. |
| Extensión propuesta de `POST /api/v1/pedidos` | Aceptar una selección de versión si aplica transferencia. Validar actividad y versión en la transacción de creación, y registrar el vínculo inmutable. Una versión retirada en carrera produce un conflicto recuperable y permite volver a elegir. Los demás métodos conservan sus contratos. |
| `GET /api/v1/pedidos/{id}/instrucciones-transferencia` | Propietario del pedido o personal autorizado. Devuelve la versión asociada visible al cliente, importe exacto, moneda, referencia del pedido y estado de disponibilidad. Respuesta no cacheable públicamente. Para pedidos históricos sin vínculo, devolver ausencia explícita conforme al contrato acordado. |
| `PUT /api/v1/pedidos/{id}/instrucciones-transferencia` | Propuesta opcional para el pedido histórico propio que admite transferencia y carece de vínculo. Solo cuando el pedido está pendiente y sin pago activo, con bloqueo del pedido y comprobación de cuenta. La operación repite sin duplicar la asignación si se envía idéntica selección. Una reasignación de cuenta retirada requiere otra política, autorización específica y auditoría. |

**Desactivación.** Una cuenta inactiva queda fuera de nuevas selecciones. Los pedidos ya vinculados conservan su versión. Si finanzas determina que una cuenta dejó de recibir abonos, se necesita una marca de indisponibilidad que indique detener nuevos intentos, mantenga el histórico y guíe la reasignación auditada. Definir qué pasa con comprobantes ya enviados y pagos en revisión antes de habilitar ese cambio.

**Checkout y cuenta.** Checkout selecciona la versión, crea el pedido y muestra instrucciones con el importe persistido. Mis pedidos y confirmación consumen el mismo servicio y modelo, junto con el estado del pago ya autorizado y el selector de comprobantes de V7.1. La referencia del pedido y la del abono deben aparecer diferenciadas. Anthony define presentación, avisos y accesibilidad. Frontend coordina el contrato, el hook y los estados de carga, ausencia y reintento. Las pruebas deben cubrir autorización, desactivación en carrera, edición posterior, pedidos antiguos, varias cuentas, ausencia de datos en la API pública y recuperación desde ambas pantallas.

## Contrato propuesto de idempotencia

| Elemento | Propuesta concreta |
|---|---|
| Solicitud | Encabezado propuesto `Idempotency-Key` con UUID aleatorio, generado antes del primer envío. Una intención por operación, tanto en `POST /api/v1/pedidos` como en `POST /api/v1/pagos`. El frontend conserva clave y resumen mínimo del payload normalizado por usuario y operación durante reintentos y recarga. En checkout, mantener la identidad de intención aun después de perderse el identificador del pedido. |
| Identidad y huella | Autenticar antes de consultar el registro. Ámbito de usuario, operación versionada y clave. SHA-256 de JSON canónico de campos validados, usando importe decimal normalizado e identificadores. En pedido, incluir una revisión estable del carrito como precondición propuesta o conservar el vínculo al carrito tomado por el servidor en la primera ejecución. En un replay exitoso consultar la clave antes de recalcular sobre un carrito posiblemente vacío. En pagos, vincular pedido, método, importe y referencia o identificador multimedia confirmado. |
| Persistencia | Tabla PostgreSQL con `UNIQUE (usuario_id, operacion, clave)`, huella, ID de recurso, código HTTP, respuesta mínima estable y tiempos de registro y vigencia. Evitar incluir tokens, cuenta completa o comprobantes en la respuesta almacenada. Comprobar autorización vigente sobre el recurso antes de devolverlo. |
| Exclusión concurrente | Adquirir la clave bajo la restricción única y ejecutar mutación y respuesta persistida en la misma transacción. Una solicitud simultánea espera el primer commit con espera acotada o recibe `409 IDEMPOTENCIA_EN_PROCESO` y una indicación de reintento propuesta. El frontend conserva la misma clave y aplica espera acotada. Si el proceso muere antes de commit, PostgreSQL revierte marcador y operación. Esta variante no deja una operación pendiente durable que pueda trabar la clave. |
| Replay y conflicto | Tras un commit, misma clave y huella recuperan código e ID originales, sin volver a mover inventario, crear pagos ni emitir avisos. Misma clave con huella distinta devuelve `409 IDEMPOTENCIA_PAYLOAD_DISTINTO` como propuesta. Una nueva intención después de un error definitivo usa clave nueva. Frente a un error incierto, conservar la anterior. |
| Expiración | Acordar ventanas. Pasada la ventana de replay se puede guardar un marcador compacto con clave, ámbito y recurso, para devolver `409 IDEMPOTENCIA_EXPIRADA` y guiar consulta en vez de ejecutar el reenvío. No purgar marcadores sin definir cómo reconocer claves antiguas. Distinguir el TTL técnico de la intención del plazo comercial de pago. |
| Comprobante | Diferenciar idempotencia de pago y de carga. Persistir de forma segura el ID multimedia confirmado para repetir el mismo payload. Si se pierde la respuesta de carga, estudiar una clave para `POST /multimedia` o un contrato de carga asociado. Los bytes del archivo permanecen fuera del almacenamiento de claves del frontend. |
| Concurrencia existente | Mantener autorización, bloqueos de carrito, stock y cupo, estado pendiente, restricción de pago activo y comprobación de archivo propietario y de un solo uso. Dentro de la mutación, cualquier efecto externo debe salir después del commit o quedar en un registro transaccional de eventos. La clave no reemplaza los controles entre intenciones distintas. |

Regresiones mínimas. Dos procesos con la misma clave, distinta huella, mismo UUID de dos usuarios, timeout antes de mutar y después de commit, rollback y reinicio, vencimiento, replay con carrito consumido, media ya asociada y estado de pago cambiado tras el resultado. Contar en PostgreSQL pedidos, pagos, stock y avisos para comprobar un solo efecto. Verificar que una falla determinista antes de la transacción pueda corregirse conforme al contrato y que un segundo envío con clave diferente siga sujeto a los bloqueos actuales. Backend debe aprobar método, persistencia, tiempos y códigos antes de editar OpenAPI o Laravel.

## Corrección propuesta para comprobantes dañados

La matriz V7.2 confirmó HTTP 201 para JPEG, PNG y WebP truncados y para PDF sin estructura. También observó una extensión discrepante con el MIME inferido. El punto actual es `SubirMultimediaRequest` más `MultimediaController::store` y `SubirArchivoMultimedia::execute`. MIME y tamaño filtran entradas, y la lectura de dimensiones actual admite fallos sin impedir la persistencia.

1. Mantener el límite vigente de 5 MiB y validar el archivo antes de promoverlo al almacenamiento privado. Aplicar límites iniciales propuestos de ancho, alto, píxeles totales y número de cuadros según los clientes admitidos y la memoria disponible. Acordar umbrales con backend. Usar una decodificación completa que rechace truncamiento y errores del decodificador. Para formatos que toleran recuperaciones parciales, comprobar además estructura y cierre según lo que soporte la biblioteca.
2. Para PDF usar un analizador estructural mantenido, con tiempo, memoria, páginas, objetos y expansión acotados. Rechazar cabecera sin estructura, referencias rotas y PDF que solo pueda leerse tras reparación si esa es la política acordada. Definir tratamiento de cifrado, adjuntos y contenido activo. Analizar sin ejecutar JavaScript, abrir conexiones ni resolver recursos externos. La revisión estructural no sustituye controles de documentos activos o la verificación bancaria.
3. Evaluar primero las extensiones de decodificación disponibles en el runtime de Laravel y probar que cubren JPEG, PNG y WebP con errores estrictos. Para PDF, justificar una dependencia solo si el runtime no ofrece análisis estructural suficiente. Evaluar mantenimiento, soporte de formatos, licencia, límites y comportamiento ante daño. Mantener el parser en un proceso aislado si los límites del proceso PHP son insuficientes.
4. Como política inicial, derivar la extensión del tipo comprobado y devolver metadatos coherentes. Si se requiere coherencia estricta entre nombre y formato declarado, aprobar el rechazo explícito. Limitar el API a `422` con `errors.archivo` y mensajes seguros de tamaño, formato o integridad. Una falla operativa real del validador debe tener respuesta reintentable acordada y ningún archivo promocionado. Conservar autorización de propietario o ADMIN, URL pública nula y descarga privada.
5. Reusar los cuatro formatos válidos y los archivos truncados de V7.2. Añadir regresiones para excesos de dimensiones y recursos, vacío, MIME/extensión discrepantes según política, PDF protegido, borrado de cuarentena tras rechazo y ausencia de registro o binario final si se devuelve 422. Repetir comprobaciones de propietario, usuario ajeno y ADMIN tras la corrección.

## Matriz para aprobación de producto

| Decisión | Propuesta para evaluar | Responsable y bloqueo |
|---|---|---|
| Configuración fija o cuentas administrables | Fija si la rotación es infrecuente y hay responsable de despliegue. Administrable si finanzas necesita cambiar datos sin despliegue. En ambos, preservar versiones por pedido. | Producto y finanzas eligen modelo. Backend valida permisos e historial. |
| Varias cuentas activas | Admitir varias solo si existe necesidad operativa. Orden estable y selección explícita antes de confirmar. | Finanzas decide disponibilidad, orden y beneficiarios. Bloquea la UX final. |
| Plazo máximo de pago | Definir inicio, duración, zona horaria y excepciones. Separar este plazo de las horas de revisión existentes. | Producto y operaciones. Bloquea expiración. |
| Pago pendiente de revisión | Suspender vencimiento automático mientras exista un comprobante registrado pendiente y tratar los atrasos como revisión operativa. | Operaciones define SLA y escalamiento. |
| Pago rechazado | Mantener reintento explícito con motivo y decidir si reinicia, amplía o conserva el plazo original. | Producto y finanzas. V7.1 ya da reintento desde cuenta. |
| Expiración automática | Considerar solo pedidos pendientes elegibles y definir el estado visible, avisos y caso de un abono tardío. | Producto aprueba reglas. Backend define scheduler y carreras. |
| Reposición transaccional de stock | Reaprovechar la mutación de orden bajo bloqueo, con reposición una sola vez tras transición válida. Acordar cupos y pruebas contra aprobación y expiración simultáneas. | Backend implementa tras política de expiración. |
| Cancelación de pedidos pagados | Hacer explícito si se autoriza cancelar con pago aprobado antes de `LISTO`, qué motivo exige y quién lo aprueba. | Producto, operaciones y finanzas. Actualmente el pago aprobado se conserva tras cancelar. |
| Devoluciones | Registrar importe, actor, causa, estado y referencia externa. Decidir si procede total, parcial o ambos, y cuándo corresponde `REEMBOLSADO`. | Finanzas define la operación. Backend define una mutación auditada y su idempotencia. |
| Conciliación | Empezar por revisión manual contrastada con el banco. Definir evidencia del abono, claves de coincidencia y manejo de transferencias tardías o duplicadas. | Finanzas y backend. La aprobación del archivo no confirma dinero recibido. |
| Duplicidad de comprobantes | Mantener control de ID y usar SHA-256 como señal para revisión primero. Definir cuándo bloquear contenido repetido y cómo tratar reenvíos, archivos reexportados y múltiples cuentas. | Producto y finanzas. No confundir con idempotencia o conciliación de abonos. |

## Pendientes generales y fases

| Frente | Estado contrastado | Responsable |
|---|---|---|
| Perfil, productos, categorías y formularios administrativos | Desarrollo todavía usa `reglaTelefono` en perfil. V1 ya usa `validarTelefono` en #41. Las mejoras de catálogo y publicaciones siguen en #42 y #43. V4 contiene configuración y usuarios, V5 multimedia, y V6 pedidos y pagos. Mantener abiertos los pendientes originales de formularios y cobertura hasta revisar las integraciones efectivas. | Frontend funcional y revisor. Anthony para etiquetas, foco visual y accesibilidad de presentación. |
| Errores, pruebas y lint | Desarrollo conserva usos de `error.message` en administración. V5 y V6 añaden coberturas parciales y V7.1 cubre el detalle de cuenta. La combinación probada conserva cuatro avisos de lint. Siguen pendientes el barrido de avisos, cobertura restante y accesibilidad de formularios. | Frontend funcional y QA. Coordinar componentes mixtos con Anthony. |
| Conteo de artículos y referencia de pedido | C1 de la auditoría visual queda mitigado en V6 en su rama, que deja de presentar el conteo cuando el listado no trae detalles. Para mostrar conteo confiable y unificar la referencia del pedido, decidir el contrato con backend. | Frontend funcional y backend. Anthony valida presentación. |
| Localización, anticipación y salud | `APP_LOCALE=en` en el ejemplo versionado. `CrearPedidoRequest` valida desde hoy y el frontend presenta anticipación mínima. Existe ruta `/salud` en Laravel y falta en OpenAPI. | Backend y producto para confirmar la regla prioritaria de anticipación y el contrato. Frontend mantiene mensajes seguros. |
| Multimedia y base de pruebas | Validación estructural pendiente. Miniaturas y optimización siguen como mejoras separadas. Los recorridos V7 usan PostgreSQL desechable. Mantener los cuatro PHPUnit con `pcntl` como omitidos donde falte esa extensión y conservar las carreras HTTP como evidencia independiente. | Backend y QA. Anthony en la presentación de vistas previas. |
| Datos, SEO y revisión visual | La auditoría de 33 pantallas ya aporta evidencia en Chrome. Aún se requieren datos definitivos de contacto y envíos, dominio, imagen social, canonical, sitemap, Lighthouse y recorrido manual con teclado. Tablas responsive, etiquetas, tarjetas y formato visual de fechas son de Anthony. | Anthony y responsables de datos. Coordinar interfaces con frontend funcional. |
| WebSockets | Conservar el plan de V7. Publicación poscommit a destinatarios autorizados, evento de ID opaco, recarga por API, deduplicación y recuperación tras reconexión. Mensajes sin importes, cuentas, comprobantes ni motivos sensibles. | Frontend funcional, backend e infraestructura tras revisión. La fase actual mantiene el plan en documentación. |

1. **Cerrar entregas existentes.** Obtener aprobación formal de #41 y #42, resolver el P1 de #43 y revisar V4–V6 y V7.1 con la base aprobada. Aplicar el parche al integrar la segunda de V6 y V7.1. Revalidar Compare, CI y regresiones afectadas.
2. **Acordar contratos y seguridad.** Producto y finanzas deciden modalidad bancaria, acceso y política de cuentas retiradas. Backend revisa SDD, OpenAPI, idempotencia y validación de archivos. Los cambios de backend requieren autorización.
3. **Implementar por alcance autorizado.** Separar validación estructural, idempotencia e instrucciones bancarias. Probar cada bloque contra PostgreSQL y Chromium. Coordinar con Anthony las superficies de confirmación, cuenta y administración. Las fases de expiración, devolución, conciliación y WebSockets dependen de sus acuerdos respectivos.

**Mensaje para Anthony.** Al retomar, revisemos juntos la plantilla compartida de instrucciones y estados. La resolución conserva la presentación existente y deja una sola lógica de reintento en cuenta.

**Mensaje para backend.** Para decisión técnica quedan tres contratos independientes: instrucciones versionadas por pedido, idempotencia transaccional y validación estructural de comprobantes. Las propuestas detallan pruebas y permisos. Acordemos con producto los plazos y el tratamiento financiero antes de implementar.
