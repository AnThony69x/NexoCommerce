# Pendientes que no son de la zona A

Especificación de lo que quedó fuera de la tienda, con dónde está, qué hay que hacer y cómo se comprueba. Cada tarea va en una rama propia, con el flujo de `FLUJO-DE-TRABAJO.md`.

## Zona B — administración y cuenta
| Tarea | Dónde | Cómo se comprueba |
|---|---|---|
| Productos y Categorías (V2) y el resto del panel sobre el núcleo | `src/pages/admin/*`, `src/components/admin/*` | Pruebas de cada página y formulario; sin reglas escritas a mano |
| Reemplazar `error instanceof Error ? error.message : …` por `mensajeDeError` y `AlertaError` (9 usos) | `AdminProductsPage`, `AdminPublicationsPage`, `AdminProductionPage`, `AdminMediaPage`, `AdminCategoriesPage`, `AdminStoreConfigPage`, `SelectorImagenesProducto`, `ComprobanteDialog`, `ConfirmDialog` | `ApiError.message` ya sale del catálogo seguro; el texto de un 5xx nunca debe llegar a pantalla |
| Formularios con `CampoFormulario` y validadores del núcleo | `CategoryForm`, `ProductForm`, `ProductionForm`, `PublicationForm`, `StoreConfigForm`; quitar el `pattern` de `PublicationForm.tsx:145` y la regex de `AdminOrderDetailPage.tsx:43` | Cada campo con etiqueta, error en línea y `aria-invalid` |
| Perfil: dejar de importar `utils/validation.ts` (`reglaTelefono`) y usar `validarTelefono` de `utils/validaciones` | `src/pages/perfil/PerfilPage.tsx` | `utils/validation.ts` sin usos: se puede borrar |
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
