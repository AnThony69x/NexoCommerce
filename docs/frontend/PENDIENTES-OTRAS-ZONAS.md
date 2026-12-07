# Pendientes que no son de la zona A

Especificación de lo que quedó fuera de la tienda, con dónde está, qué hay que hacer y cómo se comprueba. Cada tarea va en una rama propia, con el flujo de `FLUJO-DE-TRABAJO.md`.

## Zona B — administración y cuenta
| Tarea | Dónde | Cómo se comprueba |
|---|---|---|
| Productos y Categorías (V2) y el resto del panel sobre el núcleo | `src/pages/admin/*`, `src/components/admin/*` | Pruebas de cada página y formulario; sin reglas escritas a mano |
| Reemplazar `error instanceof Error ? error.message : …` por `mensajeDeError` y `AlertaError` (9 usos) | `AdminProductsPage`, `AdminPublicationsPage`, `AdminProductionPage`, `AdminMediaPage`, `AdminCategoriesPage`, `AdminStoreConfigPage`, `SelectorImagenesProducto`, `ComprobanteDialog`, `ConfirmDialog` | `ApiError.message` ya sale del catálogo seguro; el texto de un 5xx nunca debe llegar a pantalla |
| Formularios con `CampoFormulario` y validadores del núcleo | `CategoryForm`, `ProductForm`, `ProductionForm`, `PublicationForm`, `StoreConfigForm`; quitar el `pattern` de `PublicationForm.tsx:145` y la regex de `AdminOrderDetailPage.tsx:43` | Cada campo con etiqueta, error en línea y `aria-invalid` |
| Perfil: migración a `validarTelefono` integrada mediante #41 | `src/pages/perfil/PerfilPage.tsx` | `utils/validation.ts` sin usos: se puede borrar |
| Pruebas faltantes: 8 páginas admin y los componentes de formulario, `MisPedidosPage`, `MiPedidoDetallePage`, `NotificacionesPage` | `src/pages/admin`, `src/components/admin`, `src/pages/orders`, `src/pages/notifications` | `npm run test` |
| Avisos de lint (`useMemo` con dependencias inestables) | `AdminCategoriesPage:16`, `AdminOrdersPage:17`, `AdminPaymentsPage:22`, `AdminProductsPage:23`, `AdminUsersPage:19` y `ProductForm.tsx:61` | `npm run lint` sin avisos |
| Accesibilidad de formularios admin | `label`/`htmlFor` en `CategoryForm`, `ProductionForm`, `ProductForm`; nombre accesible de los botones de `SelectorImagenesProducto` | Ampliar `AccesibilidadTienda.test.tsx` con las piezas admin |

## Backend (encargado de la API)
| Tarea | Dónde | Detalle |
|---|---|---|
| Mensajes de validación en español | `backend/lang/es/validation.php` y `APP_LOCALE=es` | Hoy `APP_LOCALE=en`, sin `lang/`; ~31 requests sin `messages()`. Si se agregan códigos de negocio o mensajes propios nuevos, añadirlos a `frontend-web/src/utils/validaciones/mensajes.ts` |
| Regla de 3 días de anticipación | `CrearPedidoRequest` (hoy solo `after_or_equal:today`) y `Aplicacion/Pedidos/CasosUso/CrearPedidoDesdeCarrito` con `config('pedidos.dias_minimos')` | El frontend ya la aplica; el backend aceptó una fecha de mañana |
| Imágenes ligeras | `Aplicacion/Multimedia/.../SubirArchivoMultimedia` | Sin miniaturas ni WebP; las imágenes demo pesan ≈ 2,3 MB. Definir dimensiones consultando la configuración efectiva antes de validarlas en el frontend |
| Pruebas contra la BD real | `phpunit.xml`, la configuración de pruebas y `tests/Integracion/{Pedidos/PedidosConcurrentesTest,Pagos/PagosConcurrentesTest,ApiConfigTest,VerificarBaseDatosTest}` | Usar una BD de pruebas separada; esas cuatro clases no usan `DatabaseTransactions`. No correr la suite completa sobre datos que importen |
| Contrato | `docs/04-api/openapi/openapi.yaml` | Falta `/salud`; comparar métodos y esquemas con `routes/api.php` |

## Otros PR abiertos
- **#26 (Natalia, hacia `main`):** toca `LoginPage`, `RegisterPage`, `utils/validation.ts`, `package.json` y `package-lock.json`. Choca con lo ya integrado en `feat/desarrollo`. Decidir: cerrarlo, rehacerlo sobre `feat/desarrollo` o integrarlo adaptado.
- **#34 (infraestructura):** confirmar con su autor que no toca la app.

## Datos que faltan (los aporta Anthony)
- **Contacto, Envíos y Preguntas frecuentes:** teléfono, correo, dirección, horarios, costos, zonas y tiempos de envío. Contacto lee estos datos del panel de configuración de la tienda; el texto de Envíos y Preguntas está en `frontend-web/src/pages/info/contenidoInfo.ts`.
- **SEO:** dominio de producción, imagen de 1200×630 para `og:image`, etiqueta canónica y `sitemap.xml` (`frontend-web/index.html`, `frontend-web/public/`).
- **Mediciones en el navegador:** Lighthouse (Accesibilidad y Buenas prácticas ≥ 90, CLS < 0,1) y recorrido solo con teclado de cabecera, catálogo, detalle, carrito, checkout y registro.


## Cierre para la presentación

La rama de entrega es `feat/desarrollo`. Los PR #41 y #42 incorporan autenticación, perfil y catálogo. #43 incorpora Publicaciones y producción tras la corrección de reactivación de #49. #51–#54 cubren logout, configuración, usuarios, multimedia, pedidos y pagos. La revocación de sesiones al desactivar cuentas y la recuperación del primer pago o de un pago rechazado corresponden a #50 y #55. El trabajo de interfaz visual que ya incorporó el equipo se conserva.

- **Validaciones.** Perfil usa el validador común tras #41. Se conservan los pendientes de mensajes de backend en español, la regla comercial de anticipación, dimensiones y estructura de archivos, accesibilidad funcional y lector de pantalla. El flujo actual permite cambiar contraseña dentro de la cuenta. Las rutas existentes no ofrecen recuperación por correo.
- **Base de pruebas.** Laravel, PostgreSQL y Chromium se verificaron con datos ficticios y una base independiente. Las cuatro pruebas de concurrencia pasaron en Linux con `pcntl`. La restauración de prueba conservó los conteos de pedidos, pagos, multimedia y usuarios. Esa comprobación no constituye una prueba de restauración de producción ni de archivos y permisos.
- **Pagos.** La demostración puede crear un pedido, adjuntar un comprobante ficticio, rechazar o aprobar como ADMIN, reanudar desde Mis pedidos y completar las transiciones del pedido. La aprobación representa una revisión manual de la evidencia. Las cuentas bancarias versionadas, la idempotencia de servidor, la validación estructural de comprobantes, la expiración, la conciliación y las devoluciones siguen pendientes de contrato. No se requieren pagos ni datos bancarios reales para presentar el flujo.
- **Pendientes de despliegue.** Revisar aprobaciones y checks sobre el SHA candidato, secretos de entorno, HTTPS, CORS, SMTP si se requiere correo real, respaldos de base y multimedia, recuperación de roles y reversión de migraciones. Mantener WebSockets en planificación hasta acordar autorización de canales y eventos tras commit.

### Ensayo local

Partir de `feat/desarrollo`, seguir la [guía de integración](../04-api/guia-integracion-web-movil.md) y crear una base desechable con configuración de prueba. Ejecutar las migraciones y sembrar únicamente los datos de `IntegrationDemoSeeder`, con las credenciales locales fuera del repositorio. Usar dos sesiones de navegador para cliente y ADMIN. Comprobar catálogo, personalización y carrito, y seguir el pedido hasta su revisión y entrega. En administración, mostrar además la reactivación de una publicación archivada y la actualización de configuración. Conservar la referencia final de la rama y los enlaces a CI del ensayo. Reservar `main` y cualquier despliegue para una aprobación separada.
