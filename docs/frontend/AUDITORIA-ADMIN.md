# Auditoría frontend — Zona B

Fecha de revisión: 2026-12-06. Rama revisada: frontend-web/admin. Commit base actualizado: de83d6c. En esta fase se autoriza corregir el cambio de contraseña y rediseñar dashboard/layout; esta auditoría no modifica backend, contratos ni núcleo compartido.

## Alcance y estado

Se revisaron las guías frontend de Zona A y B, el acuerdo de validaciones, el plan de mejora de tienda, el README general, la documentación en docs/04-api/, el workflow frontend-ci.yml, las rutas y formularios de Zona B, tipos y servicios TypeScript, utilidades de validación, FormRequests de Laravel, esquemas SQL y migraciones.

Se integró por fast-forward el commit de83d6c de origin/feat/desarrollo, que actualiza el acuerdo v2 y el plan de Zona A. La rama de Anthony origin/frontend-web/tienda también tiene una versión de trabajo de utilidades en src/utils/validaciones/; ese trabajo no está integrado en feat/desarrollo. La rama de Anthony no se fusionó.

Inventario: 17 pantallas en alcance —11 administrativas, 4 de cuenta y 2 de autenticación— y 9 elementos form: 5 administrativos, 2 de registro/login y 2 en perfil. Hay además ingreso de archivos en Multimedia, reintento de pago en MiPedidoDetallePage, filtros, cambios de estado y selectores; esos flujos también reciben o modifican datos. Referencias de rutas: frontend-web/src/routes/AppRouter.tsx:116-163. Formularios: RegisterPage.tsx:87, LoginPage.tsx:79, PerfilPage.tsx:197 y 319, y los cinco componentes de components/admin/.

## Inventario de pantallas y datos editables

| Grupo | Pantallas | Entradas o acciones que modifican datos |
|---|---|---|
| Panel | Dashboard; productos; categorías; pedidos; detalle de pedido; pagos; usuarios; publicaciones; multimedia; producción; configuración | Búsquedas/filtros; alta y edición de producto/categoría/publicación/capacidad/configuración; carga de archivo; cambio de estado de pedido/pago/usuario/multimedia; selección de categoría, tipo, estado, método y destino. Rutas en AppRouter.tsx:153-163. |
| Cuenta | Perfil; mis pedidos; detalle de pedido; notificaciones | Nombre, teléfono, contraseña actual/nueva/confirmación; reintento de pago con método, referencia o archivo; lectura de notificaciones. |
| Autenticación | Inicio de sesión; registro | Correo y contraseña; nombre, correo, teléfono, contraseña, confirmación y aceptación de términos. |

Campos auditados: texto libre, nombre de persona, nombres/títulos de producto/categoría/publicación/tienda, email, teléfono, contraseñas, IDs y selectores, booleanos, precio, porciones, stock, capacidad, fecha, búsqueda/filtros, referencia de pago, multimedia y metadatos de archivo, dirección/configuración, comentarios de revisión y estados enumerados. No existe entrada de cédula o RUC en los formularios revisados.

## Hallazgos priorizados

### P1 — Bloqueantes de validación e integración

1. **Cambio de contraseña no satisface el contrato:** la pantalla obtiene y coteja la confirmación, pero el recorrido descarta ese valor; authService envía solo password_actual y password_nueva, mientras que CambiarPasswordRequest aplica confirmed y la especificación exige password_nueva_confirmation. El envío termina en 422. Evidencia: PerfilPage.tsx:84-99 y authService.ts:129-137; backend/app/Http/Requests/Usuarios/CambiarPasswordRequest.php:18-21; docs/04-api/specs/02-usuarios.spec.md:123-134.
2. **Teléfono de usuario puede rebotar en PostgreSQL:** la utilidad admite espacios, puntos, guiones y paréntesis, y authRepository solo recorta extremos. PostgreSQL exige dígitos con + opcional y 7–15 dígitos en auth.usuarios.telefono. Registro y perfil permiten entradas formateadas pero no las normalizan antes de persistir. La regla no está en RegistroRequest ni ActualizarPerfilRequest. Evidencia: utils/validation.ts:8,40-45; services/authRepository.ts:21-30; backend/database/schemas/01_auth.sql:14-17,35-37; Requests/Auth/RegistroRequest.php:26-31 y Usuarios/ActualizarPerfilRequest.php:19-21.
3. **Reglas locales divergen de los contratos:** varias pantallas exigen datos que la API admite como opcionales o validan menos que la API. Categoría, producto y publicación exigen descripciones aunque el contrato dice nullable; configuración vuelve obligatorios teléfono, correo y dirección, aunque son opcionales; el backend exige color primario y secundario, aunque el formulario no los marca como obligatorios. Además faltan límites máximos en varios textos y controles numéricos. Evidencia en componentes/admin/CategoryForm.tsx:88-131, ProductForm.tsx:104-155, PublicationForm.tsx:75-104 y StoreConfigForm.tsx:34-108, frente a FormRequests correspondientes.
4. **La validación de nombre propuesta no está respaldada por contrato:** solo nombre de persona tiene required/string/max:150 en los endpoints de registro y perfil. No hay mínimo de dos, patrón de letras ni restricción de números; nombre de producto/categoría admite contenido libre hasta su máximo. No aplicar un validador universal de “nombre de persona” a productos, categorías, títulos o tienda.
5. **La propuesta de máximo de contraseña no es correcta como está escrita:** registro y cambio de clave solo especifican mínimo 8; el código real usa PHP PASSWORD_BCRYPT, cuyo límite práctico es 72 bytes, no siempre 72 caracteres Unicode. Inicio de sesión no aplica mínimo local, correctamente orientado a no alterar credenciales existentes. El máximo requiere definir bytes/caracteres, política para cuentas preexistentes y alineación con backend antes de incluirlo.
6. **La UI de publicación expone una imagen, no la lista del contrato:** API y backend admiten un array de hasta ocho multimedia IDs distintas; el formulario usa un único campo numérico de multimedia. El producto, en cambio, limita la selección local a cuatro, pero no hay máximo equivalente en el FormRequest de producto. No sustituir estos límites por el número de publicación.
7. **La carga de Multimedia se apoya en accept del navegador, sin validación local completa:** el input acepta JPEG/JPG/PNG/WebP/PDF, pero no se observa control de tamaño/MIME en el flujo antes de llamar al servicio. El backend exige archivo, tipos permitidos y máximo 5120 KB, y restringe PDF al destino comprobantes. Evidencia: AdminMediaPage.tsx:62-74 y SubirMultimediaRequest.php:27-60.

### P1 — Manejo de errores

1. El cliente guarda status, message, errors y codigoError en ApiError, pero los formularios de autenticación y perfil solo muestran un mensaje general; no aplican errors a campos. El 422 tiene texto de respaldo, pero el interceptor prioriza siempre el message crudo de la respuesta. Evidencia: types/api.ts:27-53, services/api.ts:55-103, RegisterPage.tsx:53-57, LoginPage.tsx:44-49, PerfilPage.tsx:73-99.
2. Solo se asignan mensajes por defecto para 401, 403, 422 y 500. 400, 404, 409, 413, 429 y timeout responden al mensaje general o al texto crudo del servidor. El error de conexión se diferencia por status 0, pero no timeout de otros fallos sin respuesta. Evidencia: services/api.ts:55-68, 86-102.
3. Cualquier 401 limpia token y emite sesión expirada, incluidos los 401 de credenciales incorrectas al iniciar sesión; la especificación marca el login incorrecto como 401. Debe distinguirse el endpoint público del vencimiento de una sesión autenticada. Evidencia: api.ts:78-84; docs/04-api/specs/01-autenticacion.spec.md:295.
4. Los errores de formulario no son uniformes. Auth y perfil asocian algunos errores locales con aria-invalid/aria-describedby; ProductForm, CategoryForm y PublicationForm no lo hacen en todos los campos. El código no implementa foco al primer error ni resumen enlazado. No todas las reglas del submit tienen prevención contra doble envío; Auth y pago de cuenta sí deshabilitan por estado, pero los controles de varios formularios administrativos no.
5. AdminResourceState y feedback renderizan el texto recibido como error. Hay que asegurar que el valor sea un mensaje frontend seguro, y nunca una excepción, consulta SQL, stack trace, token o detalle interno. No se halló evidencia de que la API esté enviando SQL; el riesgo viene de propagar sin filtro message/error.
6. El acuerdo plantea reintentar para error de servidor, pero no debe reenviarse automáticamente una mutación no idempotente sin confirmar estado o contar con garantía de idempotencia. Presentar primero el estado y permitir una acción explícita segura.
7. La asociación 422 debe traducir nombres snake_case a campos UI camelCase (por ejemplo, nombre_completo a fullName), campos no mapeados a error general, y rutas Laravel con punto/índice para listas como imagenes.0.multimedia_id. Definir el mapa por formulario antes de adoptar un helper genérico.
8. AdminFeedback asigna role=status incluso a errores; un fallo debe anunciarse con semántica de error apropiada sin generar anuncios repetidos mientras se corrige. Evidencia: components/admin/AdminFeedback.tsx:7-19.
9. En v2, mensajeDeError permite como último recurso el mensaje de backend, mientras que la misma sección prohíbe mostrar el texto crudo. Requiere una política explícita de mensajes fijos/allowlist de códigos; un campo message no puede considerarse seguro solo por estar dentro de ApiError.
10. En 401, v2 cubre login/registro/OAuth, pero hay que preservar el 429 de bloqueo de login y no borrar una sesión vigente en fallos de autenticación pública.

### P2 — Reglas ambiguas o sin respaldo

- La propuesta de teléfono se basa en una constraint de auth.usuarios. No debe asumirse que tienda.telefono y pedidos.telefono_contacto tienen la misma constraint: en sus esquemas solo se ve VARCHAR(20). Una normalización común puede aceptarse como política frontend si primero se valida la gramática permitida; no se deben borrar letras u otros caracteres arbitrarios.
- Cédula y RUC no aparecen como campos en schemas, migraciones, FormRequests, contratos ni formularios actuales. Ambos son no aplicables; un validador aislado queda como propuesta futura hasta que un requisito de negocio lo necesite.
- La fecha de tres días aparece solo en utils/validation.ts de Zona A. CrearPedidoRequest acepta fecha_entrega desde hoy (after_or_equal:today). Es un riesgo de que la interfaz acepte/rechace fechas de manera distinta a la API, pero es de Zona A y no se modifica aquí.
- La propuesta de dirección (mínimo cinco caracteres, una letra y prohibición general de controles), comentario de máximo 2000, búsqueda de máximo 100, referencia de pago de mínimo cuatro con patrón, y cantidad máxima 99 no tiene respaldo general en los contratos revisados. Mantener las reglas de cada endpoint y pedir definición de negocio antes de elevar restricciones.
- El SQL permite pagos estrictamente mayores a cero, pero el regex del contrato de API admite “0.00”; precios de producto y cantidades de carrito permiten cero y cantidades positivas, respectivamente. Reconciliar la regla de monto solo con backend, sin imponer “>0” a todos los valores monetarios.
- FormRequests de orden, usuario y tienda limitan teléfono a 20 caracteres; la constraint de 7–15 dígitos aplica al teléfono de usuario. La documentación debe distinguir scope de campo y dejar anotada la diferencia en vez de prometer equivalencia general.
- v2 afirma que el backend impone un máximo de 2000 para indicaciones/comentarios. Los contratos y Requests revisados usan nullable|string sin máximo (por ejemplo CrearDisenoPersonalizadoRequest.php:22, VerificarPagoRequest.php:21); el máximo 2000 no es una regla vigente del servidor.
- El máximo de contraseña de 72 bytes se declara frontend-only, pero la tabla no lo limita explícitamente a registro/cambio; el login no debe aplicar ese límite, normalizar ni truncar el valor. El backend usa PASSWORD_BCRYPT en alta/cambio y no limita longitud. PHP trunca más allá de 72 bytes, por lo que el backend debe mantener un límite equivalente para contraseñas nuevas para evitar entradas ambiguas.
- Las reglas de correo/dirección deben indicar obligatoriedad por operación: correo de tienda es nullable y dirección de tienda es nullable; dirección de pedido es requerida solo para DOMICILIO. Un campo genérico requerido no representa esos contratos.
- Búsqueda: la propuesta de recortar silenciosamente a 100 no coincide con el endpoint administrativo de productos que acepta buscar hasta 150; los demás filtros tienen contratos distintos. No truncar una búsqueda sin indicarlo.
- El texto “la extensión debe coincidir con el tipo” no está especificado como regla explícita en SubirMultimediaRequest; el contrato aplicado es mimes y 5120 KB, con PDF limitado a comprobantes. Confirmar si hay una regla adicional antes de exigirla.

### Evidencia de contratos y esquema

| Recurso | Implementación backend/API | Restricción SQL relevante |
|---|---|---|
| Auth/perfil/contraseña | RegistroRequest.php:26-31; LoginRequest.php:18-22; ActualizarPerfilRequest.php:19-21; CambiarPasswordRequest.php:18-21 | schemas/01_auth.sql:14-43 |
| Categorías/productos | CrearCategoriaRequest.php:23-32; CrearProductoRequest.php:22-39 | schemas/04_catalogo.sql:32-38, 62-64; descripción de categoría/producto TEXT en schemas/04_catalogo.sql |
| Publicaciones/producción | CrearPublicacionRequest.php:20-27; CrearConfiguracionProduccionRequest.php:20-23 | schemas/05_publicaciones.sql:9-17, 34; schemas/07_produccion.sql:9-14 |
| Tienda/multimedia/pagos | ActualizarConfiguracionTiendaRequest.php:20-31; SubirMultimediaRequest.php:27-60; RegistrarPagoRequest.php:20-25 | schemas/03_tienda.sql:7-24; schemas/08_pagos.sql:10-20 |
| Pedidos | CrearPedidoRequest.php:20-25 | schemas/06_ventas.sql:120-140, 209-213 |

Las especificaciones públicas se encuentran en docs/04-api/specs/01-autenticacion.spec.md:105-109, 149-151; 02-usuarios.spec.md:93-95, 130-134; 03-categorias.spec.md:104-109; 04-productos.spec.md:277-291; 06-pedidos.spec.md:109-115; 07-pagos.spec.md:95-102; 08-multimedia.spec.md:69-71; 09-tiendas.spec.md:107-119; 11-publicaciones.spec.md:120-128; 12-produccion.spec.md:114-120.

### P2 — UX, visual y accesibilidad

- Layout: el menú móvil usa un overlay propio con aria-expanded, pero no se observa gestión de foco, cierre con Escape ni semántica de diálogo; al abrirlo no se oculta el contenido de fondo. Evidencia: layouts/AdminLayout.tsx:96-160. El encabezado es fijo y genérico, sin nombre de pantalla.
- Varios controles eliminan el outline y cambian solo el borde al enfocar (por ejemplo AdminLayout navegación y CategoryForm), lo que requiere comprobar el indicador de foco en todas las combinaciones. Auth usa outline-none y borde al foco. Evidencia: AdminLayout.tsx:50-55; CategoryForm.tsx:18-20; LoginPage.tsx:94.
- AdminTable ya contiene overflow-x-auto, encabezados scope=col y área blanca, buena base móvil; falta verificar densidad, acciones en anchos 320 px y comportamiento de tablas reales. Evidencia: components/admin/AdminTable.tsx:8-29.
- RequestState/AdminResourceState cubren estados de espera, error, recarga y datos persistidos; mejorar composición sin exponer causas crudas. AdminResourceState.tsx:12-28.
- Errores bajo campo usan role=alert en múltiples campos; al validar en cada cambio puede generar anuncios repetitivos. Acordar región live, prioridad de anuncios, foco y primer error. Confirmar además foco de teclado, 320 px, zoom y lectores.
- La UI mantiene paleta y componentes de piedra/marrón/rosa, pero hay variación entre formularios; inputs y botones a menudo usan outline-none/focus:border, textos pequeños y botones oscuros. No se hizo prueba visual de navegador en esta auditoría.

## Evaluación del acuerdo de Anthony

| Propuesta | Evaluación | Conclusión |
|---|---|---|
| Reglas por campo | Requiere modificación | Adoptar por endpoint/tipo de campo, no aplicar límites globales sin contrato; corregir reglas no respaldadas y vacíos enumerados en la matriz. |
| Presentación de errores | Conforme con observaciones | Inline, asociación, teclado y resumen/foco son correctos; agregar casos de campos dinámicos, errores generales y límites de anuncios accesibles. |
| Máximo de contraseñas en 72 caracteres | Requiere modificación | El hash efectivo es bcrypt; la unidad relevante es bytes UTF-8. No establecerlo como 72 caracteres ni cambiar el login; confirmar política backend para alta/cambio y cuentas existentes. |
| Normalizar teléfono | Conforme con observaciones | Validar primero, permitir solo separadores explícitos, quitar únicamente esos separadores, conservar + al inicio y validar el resultado 7–15 dígitos. Vacío opcional pasa a null. Aplicar la regla DB de forma específica al teléfono de usuario. |
| Arquitectura compartida | Conforme con observaciones | Nuevas carpetas y helper son compatibles en principio, RHF ya existe; no hay núcleo borrador en este commit. Contrato necesita mapa de errores y tipos para campos anidados, errores generales, mensajes seguros y estados/reintentos. |
| Ramas y reparto | Conforme | PR de Anthony hacia feat/desarrollo, revisión cruzada, merge en la rama de Zona B y cambios de Zona B en sus rutas autorizadas. Archivos compartidos requieren aviso; ningún push/PR realizado. |
| Cambios antes de aprobar | Requiere modificación | Corregir el acuerdo y la afirmación de núcleo existente; precisar contraseña, teléfono por campo, reglas no contractuales, alcance de 3 días, archivos Jpeg y tamaño, tipos de errores/reintentos y 422 anidados. Aprobación sigue sin marcar. |
| Cobertura de admin/cuenta | Conforme con observaciones | Los dos componentes pueden cubrir formularios básicos, pero el acuerdo debe incluir formularios dinámicos, filtros, cargas y el reintento de pago de cuenta; la adopción se hará por grupos de campos y mapeos. |

La casilla de Zona B permanece sin marcar: la v2 aún contiene discrepancias de contrato y ambigüedades de alcance indicadas arriba. Se revisará de nuevo cuando Anthony actualice el documento.

## Estado de pruebas y entorno

El frontend declara scripts lint, test (Vitest) y build en frontend-web/package.json:7-11; CI usa Node 24.21.0, npm ci, lint, test, build y npm audit en .github/workflows/frontend-ci.yml. Hay 14 archivos de pruebas frontend listados; dentro de la zona B hay cobertura de rutas, contexto, confirmación, dashboard, pedidos, pagos y notificaciones, además de utils/validation.test.ts. No se encontraron pruebas de los formularios de registro/login/perfil ni de mapeo API 422 por campo.

Riesgo de integración CI: frontend-ci.yml corre en push a frontend-web/**, pero el filtro pull_request solo incluye main e integration/**; feat/desarrollo no está entre los destinos. El push de una rama puede validar, pero un PR hacia feat/desarrollo no activa este workflow por evento pull_request. Se documenta sin modificar CI.

En la base de83d6c, Node 24.21.0 y npm 11.19.0 permitieron instalar el lock, pasar lint con seis advertencias, 52 pruebas en 14 archivos y build. Tras los cambios pasaron 55 pruebas en 15 archivos, build y lint con las mismas advertencias. PostgreSQL 17.12 y PHP 8.5.13 en contenedores locales permitieron migrar, ejecutar bd:verificar, sembrar IntegrationDemoSeeder y comprobar salud, login ADMIN y CLIENT, dashboard, perfil y cambio de contraseña real. Chromium comprobó los cinco anchos solicitados y el menú móvil con teclado. La revisión manual con lector de pantalla y una medición formal de contraste quedan pendientes.

## Archivos compartidos que pueden requerir coordinación

- services/api.ts y types/api.ts: selección de mensajes seguros, contexto de 401, cobertura de códigos de estado y normalización de errors; la guía README-admin.md:113-120 exige aviso y cambio separado.
- utils/validation.ts: mantener adaptador mientras Zona A migra; no editar reglas compartidas en paralelo.
- forms/error core propuesto en src/utils/validaciones/ y src/components/formularios/: responsabilidad de Anthony y PR propio. Zona B no creará equivalentes.
- paymentsService.ts y checkout/PaymentMethodSelector.tsx se usan en tienda y detalle de pedido del cliente; cualquier cambio estructural requiere coordinación.
- types/auth.ts, types/api.ts, tipos admin, AdminContext y servicios: cambiar solo si el mapeo del acuerdo lo necesita, separando archivos compartidos.
- AppRouter.tsx, index.css, package manifests, common RequestState/Dialog/PasswordInput y servicios compartidos: evitar tocar mientras se hacen pantallas independientes; seguir README-admin.md.

## Riesgos y decisiones pendientes

1. Confirmar con responsable backend el máximo de bytes de contraseña nueva y de cambio, la compatibilidad con contraseñas heredadas y qué respuesta tendrán entradas >72 bytes.
2. Confirmar si el contrato telefónico fuerte aplica únicamente a auth.usuarios o también se requiere para tienda/pedido; backend hoy no valida el formato en esos FormRequests.
3. Confirmar si algunas reglas de texto (mínimos, patrones y max length) son decisiones de negocio o solo propuestas; no endurecer antes de esa confirmación.
4. Corregir el payload de cambio de clave cuando se autorice fase funcional; no se arregla en esta auditoría.
5. La rama origin/frontend-web/tienda contiene borradores de validadores bajo src/utils/validaciones, pero no están integrados en feat/desarrollo y en esa rama no se halló todavía src/components/formularios. La Zona B no modifica esos archivos.
6. El trabajo visual solo se podrá verificar en navegador cuando el entorno local tenga runtimes/dependencias.
7. La aprobación documental está pendiente de corregir max de comentarios, reglas por contexto, alcance de contraseña login, mensaje backend seguro, amount 0/SQL y truncamiento de búsqueda.

## Responsabilidades actualizadas

- Anthony: Zona A, núcleo y pruebas en src/utils/validaciones/ y src/components/formularios/, corrección 401 en services/api.ts. No modificar esos archivos ni utils/validation.ts ni components/common desde Zona B antes de integrar su PR.
- Michael: documentación y revisión, cambio de contraseña de perfil con prueba, dashboard y layout/sidebar; PR de CI en rama independiente. Adopción del núcleo por Zona B después de su integración.

## Revisión del PR #27

El núcleo de Anthony está en frontend-web/validaciones, HEAD 7b29c0d. El check remoto y la ejecución independiente de 187 pruebas en 23 archivos pasaron. Lint registró seis advertencias existentes y build pasó. Dictamen recomendado REQUEST CHANGES por manejo de mensajes y cuerpos inesperados, alcance de 401 y validación de teléfono y Unicode. La casilla de Zona B sigue pendiente. Michael corrige perfil, dashboard, layout y el CI en su rama independiente. La adopción de las reglas y componentes permanece pendiente de integración. Orden de adopción previsto: autenticación y perfil, catálogo y producción, configuración y multimedia, pagos y demás acciones administrativas.

## Segunda revisión del PR #27

La segunda revisión de ebf137b reprodujo 200 pruebas en 23 archivos, build y lint con seis advertencias existentes. El check remoto corresponde a push. El agrupamiento 422 y el mínimo Unicode de contraseña quedaron corregidos. Siguen abiertos la confianza en mensajes 4xx y 422, la resolución de 401 sin verificar el origen ni la base individual y el recorte previo de tabulaciones y saltos del teléfono.

## Revisión de 0f091a1 del PR #27

Node 24.21.0 y npm 11.19.0. Pasaron instalación desde lock, 203 pruebas en 23 archivos y build. Lint conservó seis advertencias y cero errores. Diez comprobaciones locales adicionales confirmaron los casos de teléfono y la diferencia entre el mensaje general seguro y el texto 422 que aún llega al campo y al resumen. El interceptor también conserva el mensaje crudo 4xx para consumidores existentes que leen ApiError.message. Sigue pendiente el P1 de seguridad. El check remoto del núcleo pasó por push. Los PR #28 y #29 siguen abiertos, con checks verdes y sin aprobación formal de Anthony.

## Adopción V1 y sincronización del PR #31

El PR #31 fue revisado en 250a31b y se integró en 09c9aaa tras 260 pruebas independientes y CI combinado exitoso. La rama frontend-web/filtros no aparece en el remoto ni tiene PR localizable. No hay cambios de Anthony adoptados en Login o Registro. En Zona B se adoptó el núcleo en edición de perfil y cambio de contraseña. Se verificaron cinco anchos, validación local, 422 inducido con foco y conservación del dato, y edición y cambio de contraseña reales con restauración.

### Verificación de cierre de V1

Nueva consulta de cierre: frontend-web/filtros sigue sin referencia remota ni PR. El #32 está en verde y pendiente de revisión cruzada. Chromium volvió a verificar las pantallas existentes de Login y Registro en cinco anchos, con foco y aria-invalid al enviar vacías por teclado. Registro ficticio respondió 201. Perfil y Cambio de contraseña pasaron sus recorridos reales, con 422 de perfil inducido. Lector de pantalla pendiente.

### Revisión del PR #33 y validación de V1

El #32 se integró en 5e5f98a con aprobación formal de Anthony. El #33 e2d21f8 pasó 294 pruebas independientes, lint y build. Su CI por pull_request probó la base anterior 09c9aaa. Chromium confirmó que Login conserva los símbolos del correo complejo, pero borra espacios interiores. Registro borra símbolos válidos de ese correo, descarta teléfonos fijos e internacionales y reduce el ejemplo +593991234567 a 99123 al introducirlo completo. Los cambios de identidad y pérdida de teléfonos contractualmente válidos impiden integrar el #33. Los términos abren /terminos por teclado sin marcar la casilla.

## Cierre preventivo de V1

Chromium con Laravel y PostgreSQL locales verificó Login ADMIN y CLIENT, credenciales incorrectas (401), registro con y sin celular (201), correo duplicado (422), foco y conservación del correo, teléfonos fijo e internacional en Perfil, y cambio con restauración de contraseña. La expiración se comprobó con una respuesta 401 inducida. Axe detectó contraste 4,49:1 en el layout de acceso. Tras oscurecer el texto, Login y Registro quedaron sin avisos en la vista móvil comprobada. Perfil conservó avisos de contraste y de elementos del layout público en la comprobación automatizada.

Orca 51.2 está disponible. Para la comprobación manual, iniciar Orca y Chromium gráfico, recorrer Login, Registro y Perfil con Tab y Mayús+Tab, provocar errores de campo y verificar que se anuncian etiqueta, estado, ayuda y error. Confirmar que el foco queda en el primer campo inválido y que la alerta general se anuncia una vez.

### Seguimiento de accesibilidad de Perfil

Axe reprodujo 4,49:1 en los enlaces Pedidos y Notificaciones de la navegación de cuenta. Se oscureció el texto en AccountNav. Los avisos restantes en el layout público corresponden al nombre accesible del enlace de Nathalia Angulo en el pie y a un elemento flotante fuera de las regiones semánticas. Corresponden a Zona A.
