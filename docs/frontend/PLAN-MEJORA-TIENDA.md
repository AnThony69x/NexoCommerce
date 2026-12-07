# Plan de mejora del diseño — Zona A (tienda del cliente)

Rama de trabajo: `frontend-web/tienda`. Guía de zonas y reglas de git: [`README-tienda.md`](README-tienda.md).

Este documento tiene dos partes: la **evaluación** del diseño actual y el **plan por fases** para mejorarlo. Cubre solo la zona A (tienda del cliente). El panel admin y la cuenta (zona B) son de otra persona y no se evalúan aquí.

## 0. Registro de lo pedido y orden de trabajo

| # | Pedido | Estado |
|---|---|---|
| 1 | Logo sin fondo como favicon y en la marca del frontend | Hecho |
| 2 | Páginas del pie de página (Envíos, Preguntas, Contacto, Privacidad, Términos) | Hecho |
| 3 | Guías por zona, ramas y reglas para no chocar con el compañero | Hecho |
| 4 | Evaluar el diseño y dejar un plan de mejora por fases (este documento) | Hecho |
| 5 | **Mucho énfasis en validaciones y manejo de errores:** validar todo lo que el usuario escribe (nombre, correo, número, cédula…) y definir cómo se llevan y se muestran los errores | Acuerdo v2 aceptado; falta la casilla de la zona B: [`ACUERDO-VALIDACIONES.md`](ACUERDO-VALIDACIONES.md) |
| 6 | **Desarrollar de forma visual empezando por el Hero**, viendo los cambios en vivo | Siguiente (Fase H) |
| 7 | Regla: no tocar nada de la zona del compañero | Vigente |

**Orden de ejecución:** acordar las validaciones (pedido 5) → **Fase H** (Hero e Inicio, en vivo) → **Fase V** (validaciones y errores, ya acordadas) → Fase 0 → 1 → 2 → 3 → 4 → 6 → 5 → 7.

El compañero planteó, con razón, que el sistema de validaciones y errores se acuerde **antes** de que los dos avancen, para que tienda y panel se comporten igual. Por eso la Fase V no empieza hasta que el acuerdo esté firmado; mientras tanto la Fase H no toca formularios.

### Checklist general (se actualiza en cada paso)

**Hecho**
- [x] Logo sin fondo, favicon y marca en el frontend
- [x] Páginas del pie: Envíos, Preguntas frecuentes, Contacto, Privacidad y Términos
- [x] Guías por zona (`README-tienda.md`, `README-admin.md`) y ramas
- [x] Evaluación del diseño y plan por fases (este documento)
- [x] Borrador del acuerdo de validaciones y del núcleo (sin pruebas)
- [x] **H1 — Hero**

**Pendiente, en orden**
- [x] **H2** — Categorías del Inicio
- [x] **H3** — Destacados
- [x] **H4** — Personalización
- [x] **H5** — Beneficios
- [x] **H6** — Portada que vende (carrusel, botones animados, esqueletos y ancho máximo)
- [x] Cierre de la Fase H: lint, test, build y revisión en móvil (390 y 320 px). El PR a `feat/desarrollo` se hará al final de todo, por decisión del equipo
- [x] Acuerdo de validaciones v2 aceptado por las dos zonas (la zona B marca su casilla)
- [x] **V1 a V5** — Núcleo de validadores, manejo de errores, cambio del 401 en `api.ts`, componentes y pruebas (192 pruebas en verde)
- [x] **V6** — PR único del núcleo (rama `frontend-web/validaciones`) a `feat/desarrollo`, aprobado por la zona B (#27, integrado)
- [x] **V7** — Aplicación de las validaciones en los formularios de la tienda (checkout, personalización y buscador del catálogo; `ProductInfo` y `CartItem` no tienen campo de texto; checkout probado por API contra el backend local y con pruebas)
- [x] **V8** — Guía de adopción para la zona B (`GUIA-VALIDACIONES.md`)
- [x] *(zona B)* Corrección del cambio de contraseña del perfil y PR del CI para `feat/desarrollo` (#28 y #29, integrados)
- [x] **Fase 0** — Completar tokens y componentes base (hecho: `Insignia`, `EncabezadoSeccion` y la sección 8; los tokens nuevos de `index.css` no hicieron falta, porque las clases de Tailwind ya son consistentes y es un archivo compartido)
- [x] **Fase 1** — Unificar pantallas viejas (héroes, carrito, checkout, info, 404)
- [x] **Fase 2** — Rediseño del Detalle de producto
- [x] **Fase 3** — Pulido de Catálogo y tarjetas
- [x] **Fase 4** — Navegación y móvil (hecho: hamburguesa y panel móvil, header pegado, filtros plegables, pie en 2 columnas; revisado a 320 y 768 px en Inicio, Catálogo, Detalle y Carrito. Safe-area: no hace falta, porque sin `viewport-fit=cover` el navegador ya respeta la barra inferior de iPhone, y cambiar el `viewport` de `index.html` (archivo compartido) no aporta nada hoy)
- [~] **Fase 6** — Accesibilidad y rendimiento (hecho todo lo de código; falta medir Lighthouse, el recorrido con teclado y `srcset`/WebP, que depende del backend)
- [x] **Fase 5** — Movimiento y microinteracciones
- [x] **Fase 7** — QA visual y cierre (PR final a `feat/desarrollo`: #30)
- [ ] `feat/desarrollo` → `main` (con CI en verde y revisión del compañero). Ya están integrados #27, #28, #29, #30, #31, #32 y #33; falta la zona B (Productos y Categorías en adelante), los datos reales de la tienda (Envíos, Preguntas, Contacto, dominio e imagen para el SEO) y la Fase 6

## 1. Cómo se evaluó

- Capturas con Chrome headless sobre el servidor de desarrollo local, con datos del seeder demo: Inicio, Catálogo, Repostería, Detalle de producto, Carrito vacío, Contacto (escritorio, 1440 px) e Inicio y Catálogo en móvil (390 px).
- Revisión del código de la zona A (45 archivos `.tsx` de tienda) para contar inconsistencias.
- No se midió Lighthouse real. Las metas de rendimiento se confirman en la Fase 6.

Las imágenes repetidas en el catálogo (la misma foto en productos distintos) vienen de los datos demo, no del diseño.

## 2. Lo que ya está bien

- **Identidad coherente:** crema `#fcf7f1`, marrón `#3e2c2c`, rosa palo `#c46a80`, titulares en Playfair Display y cuerpo en Inter, todo definido como tokens en `src/index.css`.
- **Inicio y Catálogo están pulidos:** hero con buena jerarquía, tarjetas con fotografía, filtros, paginación y pie de página con el logo.
- **Buena base de accesibilidad:** foco visible, `aria-label` en botones de ícono, `prefers-reduced-motion` respetado.
- **Cobertura mínima de pruebas:** hay tests de Repostería, Catálogo y Detalles.

## 3. Problemas encontrados

| ID | Pantalla | Problema y evidencia | Prioridad |
|---|---|---|---|
| P1 | Casi toda la tienda salvo Inicio y Catálogo | **Dos generaciones de diseño.** Solo 10 de 45 archivos usan la fuente de titulares (`font-display`); 12 títulos `<h1>` siguen en Inter negrita: héroes de Repostería, Detalles y Sublimación, Detalle de producto, Carrito, Checkout, confirmación, Contacto, páginas informativas y 404. Se nota el salto de calidad al navegar. | Alta |
| P2 | Botones principales | **Botón principal inconsistente.** Rosa en el hero; casi negro (`bg-stone-800`) en "Agregar al carrito", "Explorar catálogo", carrito flotante, resumen del carrito, checkout, confirmación y 404 (8 archivos); y un carmesí distinto en el chip "Todas" de Repostería. | Alta |
| P3 | Detalle de producto | Es la pantalla más débil: tarjeta de compra con un gran vacío a su derecha, una sola miniatura, cantidad como input simple, "Personaliza tu producto" como formulario genérico, "También te puede gustar" con una sola tarjeta enorme, sin migas de pan, sin información de envío ni pago, sin barra de compra fija en móvil. | Alta |
| P4 | Inicio, "Elige cómo quieres celebrar" | Con 4 categorías en 3 columnas queda una tarjeta huérfana. Una categoría sin imagen muestra el texto "Imagen temporal del producto" encimado sobre su título. | Media |
| P5 | Catálogo y Repostería | Fotos muy altas (4:5, unos 430 px): caben pocas tarjetas por pantalla. El botón "Ver y personalizar" es pequeño y no hay un estado hover claro. | Media |
| P6 | Carrito vacío, Contacto, 404 | Estados vacíos sosos: caja punteada con botón negro; Contacto con el bloque "Muy pronto publicaremos…"; sin ilustración ni ícono animado. | Media |
| P7 | Móvil | El menú no tiene hamburguesa: la navegación se parte en dos filas bajo el buscador. Los filtros del catálogo no tienen versión en cajón. El carrito flotante puede tapar paginación o contenido. | Media |
| P8 | Accesibilidad | 11 textos de 8 a 11 px (`text-[9px]` y similares) en cabecera, tarjetas y secciones del Inicio: poca legibilidad y riesgo de contraste. | Alta |
| P9 | Rendimiento | 10 `<img>` en la tienda, solo 5 con `loading="lazy"` y ninguna con `width`/`height` (riesgo de saltos de diseño). Las fuentes se cargan con `@import` en el CSS, que bloquea el render. Imágenes PNG pesadas sin `srcset`. | Alta |

## 4. Plan por fases

Cada fase es un pull request corto hacia `feat/desarrollo`. Orden recomendado: **H → V → 0 → 1 → 2 → 3 → 4 → 6 → 5 → 7**. La Fase 6 (accesibilidad y rendimiento) se va aplicando en cada fase y se cierra antes de los extras de movimiento.

### Cómo trabajamos en vivo (Fase H y siguientes)

Cada paso sigue el mismo bucle corto:

1. **Se acuerda el cambio** (qué se mejora y cómo debería verse).
2. **Se edita el archivo** de la zona A.
3. **El navegador se actualiza solo** (Vite recarga al guardar) en `http://127.0.0.1:5173`. Si algo se ve raro: recarga fuerte con `Ctrl+Shift+R`.
4. **Capturas antes y después** a 1440 px (escritorio) y 390 px (móvil). Para ver el móvil tú mismo: DevTools (`F12`) → icono de dispositivos (`Ctrl+Shift+M`).
5. **Tú apruebas o pides un ajuste.**
6. **Un commit por paso**, para poder volver atrás sin perder el resto.

Si el servidor de desarrollo se cae: desde `frontend-web/`, `npm run dev`. El backend corre aparte en `http://127.0.0.1:8001`.

### Fase H — Hero e Inicio, en vivo
Prioridad alta · primera en ejecutarse · esfuerzo: 2 a 3 sesiones · resuelve P1, P2, P4 (y parte de P8 y P9) en el Inicio

Se avanza en el orden en que se ve la página al hacer scroll. Solo se crea de la Fase 0 lo que el Inicio necesita: el token del botón principal, `Boton`, `Insignia` y `EncabezadoSeccion` en `components/ui-tienda/`.

- [x] **H1 — Hero** (`components/home/HeroSection.tsx`):
  - Etiqueta superior de 11 px → 12 px, y revisar la escala del titular y el espaciado.
  - Botones con `Boton` (principal rosa y secundario) y una flecha animada.
  - La línea de confianza ("Pagos con tarjeta o transferencia · Envíos a toda Ecuador") con íconos animados de camión y tarjeta.
  - Imagen principal con `width`/`height` y `fetchpriority="high"`, sin carga diferida (es la imagen grande visible al abrir).
  - **Alternativa de marca cuando no hay foto de producto:** hoy la columna derecha desaparece y queda vacía. Se diseña una composición con el logo y un fondo suave.
  - Tarjeta flotante de nombre y precio más legible.
  - Entrada animada que respeta `prefers-reduced-motion`.
  - Revisar a 320, 390, 768 y 1440 px.
- [x] **H2 — Categorías** (`CategoriesSection.tsx`, `CategoryCard.tsx`): rejilla que se adapta al número de tarjetas (sin huérfanas) y fondo de marca cuando falta la imagen (arregla el texto encimado).
- [x] **H3 — Destacados** (`FeaturedProductsSection.tsx`, `ProductCard.tsx`): tarjetas con proporción más compacta, hover claro y precio destacado.
- [x] **H4 — Personalización** (`CustomizationSection.tsx`): coherencia con el nuevo botón y títulos.
- [x] **H5 — Beneficios** (`BenefitsSection.tsx`): íconos animados y textos de 12 px como mínimo.
- [x] **H6 — Portada que vende** (pedido del usuario tras revisar el Inicio en pantalla de 2560 px):
  - Ancho máximo de 1440 px en cabecera, pie, Inicio, Catálogo y rejillas de categoría; titular fluido y mejor proporción del texto.
  - `HeroCarrusel`: hasta 5 productos con foto sin repetir, fundido con zoom lento, tarjeta de producto, flechas, puntos con progreso, pausa, deslizar, teclado y accesibilidad; sin autoplay con movimiento reducido.
  - `Boton` con tamaño `lg` y animación (elevación, presión y halo pulsante en el principal).
  - Esqueletos de carga: `Esqueleto` e `ImagenSuave` (fundido al cargar) en carrusel, categorías, destacados, tarjetas y personalización.
- [ ] Cierre: `npm run lint`, `npm run test`, `npm run build`, capturas finales y PR.

**Criterio de terminado:** el Inicio queda con un solo estilo de botón y de título, sin huecos ni texto encimado, y se ve bien de 320 a 1440 px.

### Fase V — Validaciones y manejo de errores
Prioridad alta · segunda · esfuerzo: 3 a 4 sesiones · **acuerdo v2 ([`ACUERDO-VALIDACIONES.md`](ACUERDO-VALIDACIONES.md)) aceptado por las dos zonas; falta solo que la zona B marque su casilla**

Alcance: **todo lo que el usuario escribe o sube** y **todos los errores** (de validación, del servidor, de negocio y de red). Un solo sistema compartido por la tienda y el panel; cada zona lo aplica en sus propios formularios.

**Reparto acordado**

| Quién | Qué hace |
|---|---|
| Zona A (nosotros) | El núcleo de validaciones y el cambio del 401 en `services/api.ts`, en **un PR único** hacia `feat/desarrollo`; después, aplicarlo en la tienda |
| Zona B (compañero) | Revisa y aprueba ese PR; corrige el cambio de contraseña del perfil con su prueba de regresión; abre un PR independiente del CI para `feat/desarrollo`; después adopta el núcleo en registro, login, perfil y panel |

**Paso a paso (en este orden)**

- [ ] **V0 — Acuerdo v2 cerrado:** la zona B marca su casilla en `ACUERDO-VALIDACIONES.md`.
- [x] **V1 — Núcleo de validadores** en `src/utils/validaciones/` (parte de un borrador sin pruebas) ajustado a la v2:
  - Nombre, correo, dirección, comentario, búsqueda, referencia de pago, cantidad, monto y archivos.
  - **Teléfono:** se valida lo escrito y después se normaliza (7 a 15 dígitos, `+` solo al inicio).
  - **Contraseña:** mínimo 8 caracteres y máximo **72 bytes** (con `TextEncoder`).
  - **Cédula y RUC** de Ecuador, solo en el frontend.
- [x] **V2 — Manejo de errores** (`errores.ts`): mensaje final por código de negocio, estado HTTP o mensaje del backend; `aplicarErroresServidor` con **campos anidados** (`items.0.cantidad`) y varios nombres del backend hacia un mismo campo.
- [x] **V3 — 401 en `services/api.ts`** (archivo compartido, va en el mismo PR): en `/auth/login`, `/auth/registro` y `/auth/oauth` el 401 es "credenciales incorrectas" y **no** cierra la sesión; en el resto sigue siendo sesión expirada. Con prueba.
- [x] **V4 — Componentes comunes** en `src/components/formularios/`: `CampoFormulario` y `AlertaError`, con accesibilidad incluida (`aria-invalid`, `aria-describedby`, `role="alert"`, foco al primer error).
- [x] **V5 — Pruebas** de cada validador (cédulas y RUC válidos e inválidos, teléfonos, contraseñas con acentos y emojis), de `errores.ts`, del cambio de `api.ts` y de los dos componentes.
- [ ] **V6 — PR único del núcleo** hacia `feat/desarrollo`, revisado y aprobado por la zona B antes de integrarlo. Va desde una **rama aparte, `frontend-web/validaciones`**, creada desde `feat/desarrollo` con solo los archivos del núcleo (si saliera de `frontend-web/tienda`, el PR arrastraría también todo el rediseño del Inicio).
- [~] **V7 — Aplicación en la zona A** (hecho: `DeliveryForm`, `PaymentMethodSelector`, `CheckoutPage` con errores 422 por campo y teléfono normalizado, comentario y archivo de diseño en `ProductCustomization`, `CatalogSearch` con tope de 100 caracteres y el `Header` ya saneaba la búsqueda; `ProductInfo` y `CartItem` ya acotan la cantidad con − y +, sin campo de texto que validar; `PaymentMethodSelector` conserva la propiedad `error` porque también lo usa el detalle del pedido, de la zona de cuenta. Para que el núcleo sea idéntico al del PR #27 se copiaron sus archivos corregidos a esta rama): `DeliveryForm` (teléfono, dirección, fecha), `PaymentMethodSelector` (referencia y comprobante con error en línea), `CheckoutPage` (aviso de error, errores 422 por campo, teléfono normalizado antes de enviar), `ProductCustomization` (comentario con contador y archivo de diseño), `ProductInfo` y `CartItem` (mensajes de cantidad y stock), y los buscadores de `Header` y `CatalogSearch`.
- [x] **V8 — Guía de adopción** para la zona B (`docs/frontend/GUIA-VALIDACIONES.md`): cómo usar el núcleo en registro, login, perfil y panel, con ejemplos.

**Criterio de terminado:** ningún formulario de la tienda acepta datos inválidos ni muestra un texto genérico o en inglés; todos los errores aparecen junto al campo, con el mismo aspecto; y el login distingue credenciales incorrectas de sesión expirada.

### Fase 0 — Fundamentos: tokens y componentes base
Prioridad alta · esfuerzo: 1 sesión · resuelve P2 (base) y P1 (base)

- [ ] **Tokens nuevos** al final de `src/index.css` (archivo compartido: solo agregar): color único de botón principal (rosa), radios, sombras, escala tipográfica y espaciado de sección. Sustituir el carmesí del chip por `rose-brand-dark`.
- [ ] **Carpeta nueva `src/components/ui-tienda/`** (archivos nuevos, no generan conflicto):
  - `Boton` — variantes principal (rosa), secundario y fantasma; tamaños; estado "cargando"; versión enlace.
  - `TituloPagina` — `<h1>` en tipografía de titulares, con subtítulo opcional.
  - `TarjetaSuperficie` — contenedor estándar (borde, radio, sombra).
  - `Insignia` — etiquetas como "Más pedido", "Agotado", "Personalizado".
  - `EstadoVacio` — ícono animado, título, texto y acción.
  - `EncabezadoSeccion` — etiqueta pequeña + título + enlace.
  - `Migas` — migas de pan.
- [ ] Documentar el uso de estos componentes en este README (sección 8).

**Criterio de terminado:** existe un único estilo de botón principal y de título de página, reutilizable.

### Fase 1 — Unificar las pantallas "viejas"
Prioridad alta · esfuerzo: 2 a 3 sesiones · resuelve P1, P2 y P6

- [x] **Héroes de sección:** `components/bakery/BakeryHero.tsx`, `components/details/DetailsHero.tsx`, `components/sublimation/SublimationHero.tsx` con `TituloPagina` y la misma composición.
- [x] **`components/catalog/CategoryCatalog.tsx`:** quitar la banda blanca entre los chips y los productos, y cambiar el chip carmesí por el color de marca.
- [x] **Carrito:** `pages/cart/CartPage.tsx`, `components/cart/CartSummary.tsx`, `components/cart/CartItem.tsx` con `Boton` y `TarjetaSuperficie`; carrito vacío con `EstadoVacio` y el ícono animado de carrito.
- [x] **Checkout:** `pages/checkout/CheckoutPage.tsx`, `components/checkout/*` (formulario de entrega, resumen, selector de pago, confirmación) con los mismos componentes.
- [x] **Páginas informativas:** `pages/info/PaginaInfo.tsx` y `pages/info/ContactoPage.tsx`; el bloque de Contacto sin datos usa `EstadoVacio` en vez del texto "Muy pronto…".
- [x] **`pages/NotFoundPage.tsx`** con `EstadoVacio` y botón principal.
- [x] **`components/common/FloatingCartButton.tsx`** al color de marca.

**Criterio de terminado:** ninguna pantalla de tienda tiene un `<h1>` en Inter ni un botón principal oscuro.

**Hecho en la Fase 1 (componentes creados en `components/ui-tienda/`):** `TituloPagina`, `TarjetaSuperficie`, `EstadoVacio` y `EncabezadoPagina`. `Boton` ganó la prop `estado`. `Migas` se creó en la Fase 2. Quedan para la Fase 0 `Insignia` y `EncabezadoSeccion`. Las pantallas de checkout solo cambiaron de aspecto; sus validaciones van en la Fase V (V7).

### Fase 2 — Rediseño del Detalle de producto
Prioridad alta · esfuerzo: 2 sesiones · resuelve P3

- [x] **Galería** (`components/catalog/ProductGallery.tsx`): imagen principal con miniaturas, columna pegajosa en escritorio, zoom suave.
- [x] **Panel de compra** (`components/catalog/ProductInfo.tsx`): categoría, título en tipografía de titulares, precio destacado, selector de cantidad con botones − y +, botón principal rosa, bloque de confianza (envío, pago, entrega).
- [x] **Migas de pan** con `Migas` en `pages/catalog/ProductDetailPage.tsx`.
- [x] **Personalización** (`components/catalog/ProductCustomization.tsx`): presentarla por pasos o en acordeón, con vista previa del resumen de opciones.
- [x] **Relacionados** (`components/catalog/RelatedProducts.tsx`): rejilla de hasta 4 tarjetas con el mismo tamaño que el catálogo.
- [x] **Barra de compra fija en móvil** con precio y botón.

**Criterio de terminado:** sin espacios vacíos grandes a 1440 px, y el botón de compra siempre visible en móvil.

**Hecho en la Fase 2:** galería con miniaturas y zoom suave (columna fija en escritorio), panel de compra con precio en la fuente de titulares, selector de cantidad con − y +, bloque de garantías con íconos animados, migas de pan (`Migas`, nuevo en `ui-tienda`), personalización dentro del panel, 4 productos relacionados, esqueleto de carga del detalle, estado vacío si no existe el producto y barra de compra fija en móvil (el carrito flotante se oculta ahí). La personalización cambió solo de aspecto; sus validaciones van en la Fase V (V7).

### Fase 3 — Inicio y Catálogo: pulido fino
Prioridad media · esfuerzo: 2 sesiones · resuelve P4 y P5

- [x] **Categorías del Inicio** (`components/home/CategoriesSection.tsx`, `CategoryCard.tsx`): la rejilla se adapta al número de tarjetas (sin huérfanas) y, si falta la imagen, muestra un fondo de marca sin el texto encimado.
- [x] **Tarjetas de producto** (`components/home/ProductCard.tsx`, `components/catalog/CatalogProductCard.tsx`): proporción 1:1 o 4:3, efecto hover (elevación y segunda acción), botón "Ver y personalizar" más legible, insignias con `Insignia`, precio más destacado.
- [x] **Filtros del catálogo** (`components/catalog/CatalogFilters.tsx`): barra lateral pegajosa en escritorio y filtros activos como chips.
- [x] **Estados de carga y vacío:** esqueletos de carga en las rejillas y mensaje claro cuando no hay resultados (`CatalogPage.tsx`, `ProductGrid.tsx`).
- [x] **Hero del Inicio** (`components/home/HeroSection.tsx`): ajustar espaciados y revisar la composición en pantallas intermedias.

**Criterio de terminado:** el catálogo muestra al menos 4 columnas útiles en escritorio y ninguna sección del Inicio deja huecos.

**Hecho en la Fase 3** (además de lo ya hecho en H2 y H3): encabezado del catálogo con el estilo de marca, buscador con ícono y textos de 16 px, filtros fijos al hacer scroll en escritorio con opciones más grandes y esqueleto de carga de categorías, chips de filtros más legibles, esqueleto de carga de la rejilla, estado sin resultados con botón "Quitar filtros" y 4 columnas desde 1536 px (3 en pantallas menores). El cajón de filtros para móvil queda en la Fase 4.

### Fase 4 — Navegación y móvil
Prioridad media · esfuerzo: 1 a 2 sesiones · resuelve P7

- [ ] **`components/common/Header.tsx`:** menú hamburguesa en pantallas menores a 768 px, buscador colapsable, contador del carrito visible.
- [ ] **Filtros en cajón** en móvil (`CatalogPage.tsx` y `CatalogFilters.tsx`).
- [ ] **`components/common/Footer.tsx`:** columnas en acordeón en móvil.
- [ ] **Carrito flotante** sin tapar la paginación ni la barra de compra del detalle; márgenes seguros (`safe-area`).
- [ ] Probar a 320, 390, 768, 1024 y 1440 px.

**Criterio de terminado:** sin desbordes horizontales ni elementos solapados en ningún ancho.

### Fase 5 — Movimiento y microinteracciones
Prioridad baja · esfuerzo: 1 sesión

- [x] Aviso de "agregado al carrito" con animación del ícono del carrito (hecho en el `Header`: el ícono da un salto cada vez que el carrito crece, desde cualquier pantalla, y se anuncia a lectores de pantalla).
- [x] Transiciones suaves entre estados (hover, foco, apertura de menús y cajones).
- [x] Íconos animados (`IconoAnimado`) en las acciones clave (ya existe en `components/icons/`).
- [x] Todo respeta `prefers-reduced-motion`.

**Criterio de terminado:** los movimientos ayudan a entender la acción y se desactivan con la preferencia del sistema.

### Fase 6 — Accesibilidad y rendimiento
Prioridad alta · transversal · esfuerzo: 1 a 2 sesiones · resuelve P8 y P9

- [x] **Texto mínimo de 12 px** (hecho en la zona A; quedan `AuthLayout` y `AdminLayout`, de la zona B): cambiar los 11 `text-[8..11px]` en `Header`, `CatalogProductCard`, `ProductCard`, `HeroSection`, `FeaturedProductsSection` y `CustomizationSection`.
- [x] **Contraste AA** (calculado con los tokens: todos los textos de la tienda ≥ 4,5; se corrigieron `text-stone-400` en el checkout y el botón fantasma en hover. `rose-brand` sobre blanco da 3,67 y solo se usa en íconos y bordes) de textos secundarios y de los botones sobre fondos de color.
- [x] **Imágenes** (`ImagenSuave` ahora trae `loading="lazy"` y `decoding="async"` por defecto; logos y tarjeta con `width`/`height`): `width`/`height` (o `aspect-ratio`), `loading="lazy"` y `decoding="async"` en los 10 `<img>` de la tienda, salvo la imagen principal del hero.
- [x] **Fuentes** (hecho: `<link>` con preconnect en `index.html` y se quitó el `@import` de `index.css`; ambos archivos son compartidos y el cambio es mínimo): reemplazar el `@import` de `index.css` por `<link rel="preconnect">` y `<link>` con `display=swap` en `index.html` (archivo compartido: cambio mínimo y avisado).
- [ ] **Formatos:** usar `srcset` o WebP si el backend lo permite.
- [ ] Revisar con teclado el recorrido completo: cabecera, catálogo, detalle, carrito y checkout.

**Metas:** Lighthouse de Accesibilidad y Buenas prácticas ≥ 90; cambio de diseño acumulado (CLS) < 0,1.

### Fase 7 — QA visual y cierre
Esfuerzo: 1 sesión

- [x] Capturas a 320, 390, 768 y 1440 px de Inicio, Catálogo, Detalle, Carrito, Repostería, Detalles, Sublimación, Envíos, Preguntas, Contacto y 404: sin desbordes ni saltos de estilo entre pantallas. No se revisaron en navegador real el checkout, la confirmación del pedido ni el movimiento.
- [x] Tests nuevos para los componentes de `ui-tienda` (10 pruebas en `uiTienda.test.tsx`) (con Vitest, como los existentes).
- [x] `npm run lint` (0 errores, 7 avisos antiguos de `useMemo`), `npm run test` (256 pruebas en el #30; 258 en `frontend-web/tienda-2`) y `npm run build` sin errores.
- [ ] Actualizar este README (casillas y notas) y abrir el PR de `frontend-web/tienda` hacia `feat/desarrollo`.

## 5. Resumen de esfuerzo y orden

| Fase | Tema | Prioridad | Sesiones aprox. | Depende de |
|---|---|---|---|---|
| H | Hero e Inicio, en vivo | Alta | 2–3 | — |
| V | Validaciones y manejo de errores | Alta | 2–3 | Acuerdo firmado |
| 0 | Tokens y componentes base (completar lo que falte tras H) | Alta | 1 | H |
| 1 | Unificar pantallas viejas | Alta | 2–3 | 0 |
| 2 | Detalle de producto | Alta | 2 | 0 |
| 3 | Inicio y Catálogo | Media | 2 | 0 |
| 4 | Navegación y móvil | Media | 1–2 | 1, 3 |
| 6 | Accesibilidad y rendimiento | Alta | 1–2 | se aplica en 1–4 |
| 5 | Movimiento | Baja | 1 | 1–4 |
| 7 | QA y cierre | — | 1 | todas |

## 6. Reglas de zona para este plan

- Solo se editan archivos de la zona A (ver `README-tienda.md`). No se toca nada de la zona B ni la rama `frontend-web/admin`.
- **Archivos compartidos con cambios mínimos y avisados:** `src/index.css` (solo agregar tokens al final) e `index.html` (fuentes, Fase 6).
- **No tocar** `components/common/BackButton`, `Dialog`, `ConfirmDialog`, `RequestState` ni `PasswordInput`: los usa también la zona B. Si hace falta una variante, se crea en `components/ui-tienda/`.
- Los archivos nuevos casi nunca generan conflicto: preferirlos antes que editar los compartidos.

## 7. Definición de terminado (todas las fases)

- `npm run lint`, `npm run test` y `npm run build` pasan.
- Se revisó la pantalla en móvil (390 px), tableta (768 px) y escritorio (1440 px).
- Foco visible y navegación por teclado funcionando.
- El diff solo toca la zona A y los dos archivos compartidos permitidos.

## 8. Cómo usar los componentes base (completar en la Fase 0)

Todos viven en `src/components/ui-tienda/`. Importa siempre desde ahí; no repitas estas clases a mano.

| Componente | Para qué | Propiedades principales |
|---|---|---|
| `Boton` | Acción principal, secundaria o enlace | `variante` (`principal`, `secundario`, `fantasma`), `tamano` (`md`, `lg`), `animado`, `to` (lo vuelve enlace), `estado` |
| `TituloPagina` | `h1` de cada página, en la fuente de titulares | `children` |
| `EncabezadoPagina` | Banda de encabezado de una sección de la tienda (con "Volver") | `titulo`, `etiqueta`, `descripcion`, `volverA` |
| `EncabezadoSeccion` | Etiqueta, título y acción de una sección del Inicio | `etiqueta`, `titulo`, `accion` |
| `TarjetaSuperficie` | Contenedor estándar con borde, radio y sombra | `className` |
| `Insignia` | "Más pedido", "Agotado", "Personalizado", etiquetas | `tono` (`rosa`, `marron`, `oscuro`, `suave`), `tamano` (`sello` sobre imágenes, `etiqueta` sobre fondos) |
| `EstadoVacio` | Carrito vacío, sin resultados, 404 | `icono`, `titulo`, `texto`, acciones |
| `Migas` | Migas de pan | `items: { etiqueta, to? }[]` |
| `Esqueleto` / `ImagenSuave` | Carga: bloque pulsante e imagen con fundido | `className` / `src`, `alt`, `envoltura` |
| `IconoAnimado` | Ícono de Lucide Animated que se mueve solo | `Icono`, `size` |

Ejemplos:

```tsx
<EncabezadoSeccion etiqueta="Favoritos" titulo="Pequeños lujos" accion={<Link to="/catalogo">Ver todos</Link>} />
<Insignia tono="rosa" className="absolute left-3 top-3">Más pedido</Insignia>
<Boton to="/catalogo" tamano="lg" animado>Ver catálogo</Boton>
```

Regla: si una pantalla necesita una variante nueva, se agrega aquí (archivo propio de la zona A) y no con clases sueltas.

## 8b. Pendientes tras la revisión del #30 (no bloqueantes)

Observaciones de la zona B al revisar el #30, que no impidieron integrarlo. Se resuelven en `frontend-web/tienda-2`.

- [x] **Foco en el primer campo inválido** tras un 422 en el checkout (con prueba).
- [ ] **Dimensiones de las imágenes de personalización:** hoy se valida tipo y 5 MB, no ancho ni alto. Falta definir la medida mínima o máxima.
- [x] **Mínimo de la referencia de pago:** acordado con la zona B: de 1 a 255 caracteres, rechazando vacío o solo espacios; actualizado en el acuerdo.
- [x] **Contraste del botón Volver** (`BackButton`, compartido con la zona B, aprobado por ellos): de `stone-500` (4,5) a `brown-soft` (5,4 sobre crema y 5,8 sobre blanco); mismas propiedades y comportamiento.
- [x] **Datos del plan** actualizados (cantidad de pruebas).
- [x] **Rama `frontend-web/tienda-2`:** SEO básico (Open Graph, descripción por página, datos estructurados `Product`, `robots.txt`) y carga diferida de animaciones (`LazyMotion`).

## 8c. Entrega a `main`

La salida de `feat/desarrollo` a `main` la hace el compañero (no la zona A) con la lista de [`LISTA-SALIDA-A-MAIN.md`](LISTA-SALIDA-A-MAIN.md). Lo que queda fuera de la tienda está especificado en [`PENDIENTES-OTRAS-ZONAS.md`](PENDIENTES-OTRAS-ZONAS.md). Hecho en la zona A tras la Fase 7: pruebas de la tienda (carrito, catálogo, galería, Inicio, páginas informativas), validación de entrega y cantidad unificada en el núcleo, prueba de accesibilidad básica y SEO.

## 9. Riesgos

- Las capturas usan datos demo; el juicio sobre las fotos de producto no es definitivo.
- Las metas de Lighthouse son objetivos: se miden de verdad en la Fase 6.
- Si el compañero cambia un componente de `components/common/` mientras se hace este plan, hay que traer sus cambios (`git merge origin/feat/desarrollo`) antes de cada fase.
