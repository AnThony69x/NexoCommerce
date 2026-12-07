# Plan de implementación — Zona B

Estado: fases 0 y 1 de preparación/auditoría documentadas en la rama frontend-web/admin, base de83d6c. La corrección de perfil y el rediseño de dashboard y navegación están autorizados.

## Objetivo y límites

Zona B cubre panel administrativo, pedidos de cuenta, perfil, notificaciones, autenticación y layouts propios. La tienda del cliente (Zona A), backend, contratos y operación desplegada quedan fuera de esta rama. PR parciales apuntan a feat/desarrollo; main recibe el trabajo terminado mediante la integración acordada. No se hará push ni PR sin autorización del usuario.

## Fases y dependencias

| Fase | Trabajo | Propiedad | Dependencia y salida |
|---|---|---|---|
| 0 — Sincronización | Rama frontend-web/admin sincronizada con origin/feat/desarrollo; stash anterior preservado | Zona B | Completada: de83d6c, árbol limpio tras merge |
| 1 — Auditoría | Inventario, cotejo de reglas/API/SQL, errores y UX; documentos de Zona B | Zona B | Completada en esta entrega; queda revisar decisiones del acuerdo |
| 2 — Núcleo/errores | Anthony prepara PR separado del núcleo y sus pruebas hacia feat/desarrollo. Zona B revisa compatibilidad y adopta después del merge; ningún núcleo alternativo | Anthony (núcleo); Zona B (revisión) | Antes de adoptar: actualizar acuerdo, decidir contraseña/teléfono, API error map, claves 422 y anuncios accesibles. Archivos nuevos propuestos en src/utils/validaciones y src/components/formularios; cambios de api.ts/types/api.ts se coordinan como compartidos |
| 3 — Cuenta y autenticación | Registro, login, perfil, cambio de clave; error 422 por campo, payload de confirmación, normalización telefónica y estados | Zona B | Depende del núcleo aprobado. Requiere decisión backend sobre bytes bcrypt y confirmación de que el error de contraseña de login no se trate como sesión expirada |
| 4 — Layout y dashboard | Layout responsive/teclado y jerarquía del dashboard | Zona B | Puede comenzar independientemente en archivos de Zona B, manteniendo props y comportamiento compartidos |
| 5 — Catálogo administrativo | Tablas y formularios de productos, categorías, publicaciones y producción | Zona B | Estructura de tablas puede adelantarse; validación y campos dependen del núcleo. Antes resolver diferencias descripción obligatoria, imágenes 4 vs API y publicación de hasta 8 |
| 6 — Pedidos, pagos, usuarios, multimedia, configuración | Presentación de listas/detalles, estados, formularios, filtros y carga | Zona B | Mejoras visuales de solo lectura pueden adelantarse. Reintento de pago depende de paymentsService/PaymentMethodSelector compartidos; mutaciones esperan mapa API y confirmaciones |
| 7 — QA integral | Pruebas unitarias/integración, teclado, lector, 320/390/768/1024/1440 px, mensajes y recuperación | Zona B + Anthony para core | Después de cada adopción. Requiere runtime Node/npm y backend local si se verifican recorridos reales |
| 8 — Revisión y PR | Revisar diff/contratos, pruebas reales, capturas, commits separados y PR hacia feat/desarrollo | Zona B | Solo tras autorización expresa para publicar; este turno no abrió PR ni hizo push |

## Qué puede empezar independientemente mientras Anthony desarrolla el núcleo

Se comprobó que estos cambios visuales pueden separarse sin cambiar reglas de campos, contratos ni código de Zona A:

- Dashboard: jerarquía de estadísticas, espaciado, títulos y presentación de enlaces en pages/admin/AdminDashboardPage.tsx.
- Layout: cabecera, navegación responsive, menú móvil, separación de regiones, foco y rotulado visual en layouts/AdminLayout.tsx. Mantener rutas, permisos, props y flujo actuales; probar Escape/foco como parte de accesibilidad.
- Componentes de presentación propios: AdminSectionHeader, AdminStatCard, AdminTable, AdminEmptyState y AdminStatusBadge. AdminTable ya tiene scroll horizontal. Evitar editar los componentes comunes de components/common/.
- Pantallas informativas o de lectura: AdminOrdersPage, MisPedidosPage, NotificacionesPage y secciones de lectura de detalle de pedido. Limitar el cambio a composición/espaciado; dejar filtros, acciones, requests y errores intactos.
- Estados visuales de carga/vacío que no cambien el contrato de RequestState/AdminResourceState. Si se requiere modificar el comportamiento/error del componente, esperar definición compartida.

No conviene empezar ahora la estructura interna de campos en login/registro/perfil ni los campos de los cinco formularios administrativos: adoptar después CampoFormulario reduce retrabajo y permite un criterio accesible común. Se puede preparar inventario visual sin editar esas reglas. No cambiar RequestState, PasswordInput, Dialog, ConfirmDialog ni props de componentes comunes.

## Tareas que dependen del núcleo compartido

- Crear/adoptar validadores de registro, login y perfil con mensajes consistentes y reset de errores cuando el usuario corrige.
- Aplicar errores 422 a controles de formulario, traduciendo campos API snake_case a campos UI camelCase y claves anidadas/listas a elementos.
- Implementar resumen y foco al primer campo inválido con gestión de referencias que no rompa navegación de teclado ni modales.
- Adoptar CampoFormulario/AlertaError y definir semántica aria/live para errores locales, errores de servidor y errores generales.
- Validar en cliente metadatos de archivos antes de subir, sin confiar en el atributo accept como seguridad.
- Mover las reglas de cada formulario a validación tipada sin ampliar reglas del backend por inferencia.

## Trabajo que requiere coordinación con Anthony

1. Anthony crea el núcleo en su PR; la rama Zona B no duplicará carpetas, componentes, mensajes ni pruebas.
2. Revisar nombres/exportaciones, props, esquema de errores y manejo de arrays antes de integrar; evitar depender del borrador afirmado en el acuerdo, pues en de83d6c no existe src/utils/validaciones.
3. PR de Anthony y futuros PR de Zona B apuntan a feat/desarrollo. Luego del merge, ambas ramas hacen fetch y merge de origin/feat/desarrollo.
4. Coordinar cualquier edición de services/api.ts, types/api.ts, utils/validation.ts, paymentsService.ts, tipos compartidos, index.css, package files, AppRouter.tsx y components/common. Separar cambios compartidos en commit propio y anunciarlo antes.
5. Pedir decisión al responsable backend/producto —sin hacer cambios de backend desde Zona B— sobre formatos telefónicos para todos los campos, max bytes de contraseña, reglas de búsqueda/textos y divergencia de fecha de entrega.

## Problemas de backend/API que se documentan, no se corrigen aquí

- auth.usuarios.telefono tiene CHECK de 7–15 dígitos y + opcional; registro/perfil FormRequests sólo validan nullable|string|max20. El navegador acepta separadores y no normaliza al formato SQL.
- Cambio de clave requiere password_nueva_confirmation por confirmed; authService no lo envía.
- Login incorrecto responde 401, pero api.ts trata todo 401 como sesión expirada.
- Los FormRequests no exponen máximo de contraseña; el caso de uso codifica con PASSWORD_BCRYPT. Alinear byte/Unicode y política de legado con backend.
- Tres días de anticipación solo aparece en validación frontend de Zona A; API permite desde hoy.
- API de publicación soporta ocho IDs, UI actual un ID. Producto permite una lista sin max explícito en Request y UI limita a cuatro.
- FormRequest valida formatos de algunos campos más débilmente que SQL o tipos de columna; no alterar API/BD para compensarlo.

## Estrategia de pruebas y criterios de aceptación

Pruebas por validador compartido: casos válido, vacío, espacios, fronteras de longitud, valores Unicode, números negativos/fraccionarios, enums desconocidos, formatos y normalización. Teléfono: número nacional/internacional/+593, separadores permitidos e inválidos, vacío opcional, 6/7/15/16 dígitos. Password: mínimo, confirmación, diferencia actual, Unicode y bytes en el límite únicamente después de decisión formal.

Pruebas por flujo Zona B: el submit inválido no emite solicitudes; 422 mapea cada campo y conserva valores; campos anidados y no mapeados; red/timeout, status 400/401/403/404/409/413/429/500; 401 de login no borra una sesión distinta; botón no permite doble envío; éxito anuncia resultado; archivo en límite/tamaño/MIME equivocados; selectores no aceptan valores ajenos. Cubrir lecturas, confirmaciones destructivas y no filtrar mensaje técnico.

Accesibilidad/visual: recorrido solo con teclado, foco visible, etiquetas y descripción asociada, primer error y resumen anunciados una sola vez de manera no intrusiva, modal/menú con foco y Escape, lector de pantalla, contraste sin depender del color, tabla a 320 px y zoom.

Se completaron la referencia (52 pruebas) y la ejecución final (55 pruebas), lint y build. El entorno local y las comprobaciones de navegador se detallan en AUDITORIA-ADMIN.md. Queda pendiente adoptar el núcleo después de su integración.

## Commits y pull requests

- Cambios de core/pruebas del core: PR de Anthony separado hacia feat/desarrollo.
- Cambios de Zona B: commits pequeños por pantalla o componente propio; mantener exclusivos los archivos de su zona.
- Cambios necesarios a APIs/types/tokens compartidos: commit independiente, aviso y revisión de Anthony.
- Tras cada integración, sincronizar frontend-web/admin con origin/feat/desarrollo y repetir QA.
- Antes de abrir cada PR, verificar el estado del CI en el push de la rama fuente: frontend-ci.yml escucha pull_request a main e integration/**, no a feat/desarrollo. No se modifica el workflow en este plan.
- No push, no PR y no aprobación del acuerdo hasta autorización expresa. main solo después del cierre conjunto y validación completa.

## Revisión del PR #27

El núcleo de Anthony está en frontend-web/validaciones, HEAD 7b29c0d. El check remoto y la ejecución independiente de 187 pruebas en 23 archivos pasaron. Lint registró seis advertencias existentes y build pasó. Dictamen recomendado REQUEST CHANGES por manejo de mensajes y cuerpos inesperados, alcance de 401 y validación de teléfono y Unicode. La casilla de Zona B sigue pendiente. Michael corrige perfil, dashboard, layout y el CI en su rama independiente. La adopción de las reglas y componentes permanece pendiente de integración. Orden de adopción previsto: autenticación y perfil, catálogo y producción, configuración y multimedia, pagos y demás acciones administrativas.

## Segunda revisión del PR #27

Adopción pendiente de integrar el #27. Empezar por autenticación y perfil, luego catálogo y producción, configuración y multimedia, y finalmente pagos y acciones restantes. Parametrizar cantidades por operación y stock, montos por contrato, y archivos por destino. Probar alias simultáneos, índices con IDs estables, foco del primer control inválido tras submit, resumen de huérfanos, teclado y lector de pantalla. El #28 espera revisión cruzada de Anthony.

### Orden de adopción tras integrar el núcleo

El PR #27 fue aprobado en 7572fac e integrado en 86733de. La suite del PR pasó 217 pruebas y la rama administrativa sincronizada pasó 220. La casilla de Zona B está preparada en el commit documental 22d4186.

La guía GUIA-VALIDACIONES.md se consultó en aad4ea8 de origin/frontend-web/tienda. Su ejemplo de checkout sirve como referencia. Aplicar las reglas de obligatoriedad, rangos y formatos del contrato de cada operación.

| Orden | Pantallas | Trabajo previsto |
|---|---|---|
| 1 | Login, Registro y Perfil | CampoFormulario con React Hook Form. Contraseña de login sin máximo nuevo. Validar teléfono antes de normalizar, respetar campos opcionales y preservar password_nueva_confirmation. |
| 2 | Productos, Categorías, Publicaciones y Producción | Mapear 422 anidados por camino, usar IDs estables y validar cantidades, existencias y decimales según la operación. |
| 3 | Configuración, Usuarios y Multimedia | Respetar opcionalidad por endpoint y validar tipos y límites de archivo por destino. |
| 4 | Mis pedidos, Pagos y acciones administrativas | Distinguir montos de pago de totales esperados. Usar AlertaError y mensajes de negocio del catálogo. |

Por pantalla, probar envío inválido sin solicitud, aria-invalid, alias 422, resumen de errores sin campo, foco tras enviar y conservación de datos. No aplicar heurísticas de cédula o RUC sin campos respaldados por contrato. La adopción se implementará en la siguiente fase.

### Base de V1 y seguimiento de la revisión cruzada

El PR #30 quedó integrado en `4a266f5`. La guía `docs/frontend/GUIA-VALIDACIONES.md` ya está disponible en la rama de integración. V1 queda preparada para Login, Registro, Perfil y Cambio de contraseña. V2–V8 continúan en espera de sus fases respectivas.

| Pendiente | Seguimiento |
|---|---|
| Foco tras recibir un 422 | Enfocar el primer control con error después del envío. Usar el resumen para errores sin campo visible. |
| Dimensiones de diseños | Alinear la validación con el mínimo configurable y explicar el rechazo de un archivo demasiado pequeño. |
| Referencias de pago | Confirmar el mínimo con el proveedor y distinguir el límite contractual de la regla de interfaz. |
| Contraste de BackButton | Coordinar el color de «Volver», medido en 4,49:1 en checkout. |
| Plan de tienda | Reconciliar las marcas de V6, el conteo de pruebas y la descripción del catálogo de mensajes. |
| 422 del backend en inglés | Mantener los mensajes seguros del núcleo y registrar la traducción pendiente del servidor. |
| Anticipación de entrega | Checkout exige tres días. Laravel acepta desde hoy. Alinear el contrato mediante coordinación con backend. |

## Adopción V1 y sincronización del PR #31

V1 parcial. Perfil y Cambio de contraseña adoptados localmente. Login y Registro siguen pendientes de revisar los filtros cuando exista una referencia remota. No integrar una rama de filtros directamente. La aprobación documental se publicó en el PR #32 para revisión cruzada. Línea base después del #31: 260 pruebas, cero errores de lint y siete advertencias, build correcto. Con la adopción parcial: 265 pruebas, mismo lint y build correcto. V2 queda fuera de alcance.

### Verificación de cierre de V1

V1 continúa parcial. Pendientes: publicación y revisión de filtros, adopción de Login y Registro, y comprobación con lector de pantalla. La suite de cierre confirmó 265 pruebas en 32 archivos, lint con cero errores y siete advertencias, y build correcto. La base de integración sigue en 09c9aaa. Preparar el PR funcional completo después de cerrar los formularios pendientes.

### Revisión del PR #33 y validación de V1

Base local sincronizada con 5e5f98a. V1 sigue parcial: Perfil y Cambio de contraseña adoptados, Login y Registro pendientes del #33. La suite local mantiene 265 pruebas, cero errores de lint y siete advertencias, y build correcto. En Chromium pasaron login ADMIN y CLIENT, 401 real por credencial incorrecta, expiración inducida, registro real válido y duplicado 422, foco en envío vacío, edición y restauración de perfil y contraseña, y 422 inducido en perfil. Capturas en el directorio externo V1. Pendiente sesión de lector de pantalla. V2 sigue en espera.

## Estado de salida por entregas

- V1. Cuenta y autenticación listas para revisión preventiva. Confirmar recorrido con Orca y dar seguimiento a los avisos del layout detectados por axe.
- V2. Productos y Categorías publicados para revisión preventiva. Los tres avisos de lint de catálogo se corrigieron en la rama de V2.
- V3. Publicaciones y Producción tienen contratos y recursos propios disponibles en la base común. No dependen de integrar los cambios de formularios de V2.
- V4 a V8. Mantener como pendientes el resto de formularios y listados, las pruebas de pedidos, notificaciones y pagos, los avisos de lint fuera de catálogo y la revisión final de accesibilidad. Confirmar alcance por entrega antes de intervenir.
- Salida a main. Coordinar las decisiones de backend sobre idioma de errores, anticipación, imágenes y base de pruebas. Contenido, SEO, Lighthouse y revisión formal siguen el checklist de ambas zonas.
