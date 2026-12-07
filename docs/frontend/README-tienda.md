# Frontend — Zona A — Tienda del cliente

Guía de trabajo para mejorar el frontend de NexoCommerce entre dos personas sin pisarse. Esta es la guía de la **zona A** y se trabaja en la rama `frontend-web/tienda`. La otra persona trabaja la zona **B — Panel admin y cuenta** en la rama `frontend-web/admin` (su guía: `docs/frontend/README-admin.md`).

> **Reparto vigente desde el 2026-12-07:** el frontend se divide ahora por especialidad (UI/UX y parte visual de todo el frontend; lógica de negocio e integración), no por zona. Esta guía se conserva como referencia de lo que cubría esta zona; el reparto actual y la frontera entre ambos está en [`FLUJO-DE-TRABAJO.md`](FLUJO-DE-TRABAJO.md).

> **Flujo de trabajo acordado entre las dos zonas** (ramas independientes, revisión preventiva con GitHub Compare, hallazgos P0 a P3 y quién integra): [`FLUJO-DE-TRABAJO.md`](FLUJO-DE-TRABAJO.md).

> **Plan detallado de mejora por fases (evaluación y tareas): [`PLAN-MEJORA-TIENDA.md`](PLAN-MEJORA-TIENDA.md).**
> Orden: acuerdo de validaciones ([`ACUERDO-VALIDACIONES.md`](ACUERDO-VALIDACIONES.md)) → Fase H (Hero e Inicio, en vivo) → Fase V (validaciones y errores) → resto.

## 1. Objetivo y alcance

- **Qué se hace:** mejora visual y de experiencia de usuario (UX) de las pantallas de tu zona. No se agregan funcionalidades nuevas.
- **Qué no se toca:** el backend, los contratos de la API (`docs/04-api/`), la lógica de negocio ni las pantallas de la otra zona.
- **Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router. Íconos animados de Lucide Animated (`motion`).

## 2. Preparar el entorno

Todo el desarrollo es **local y aislado**: tu propia base de datos en Docker. **Nunca uses credenciales de producción ni toques la VM o los servicios desplegados.**

1. Clona el repo y crea tu rama desde `feat/desarrollo`:
   ```bash
   git fetch origin
   git switch -c frontend-web/tienda origin/feat/desarrollo
   ```
2. Base de datos local (Postgres 17 en Docker). Desde la raíz del repo:
   ```bash
   cp .env.local.example .env.local   # pon contraseñas propias: openssl rand -hex 16
   docker compose -f docker-compose.local.yml --env-file .env.local up -d --wait
   ```
   Añade a tu `.env.local` las cuentas de prueba (inventa tus propias contraseñas, de 8 caracteres o más):
   ```
   INTEGRATION_ADMIN_EMAIL=admin@nexo.local
   INTEGRATION_ADMIN_PASSWORD=<tu contraseña>
   INTEGRATION_CLIENT_EMAIL=cliente@nexo.local
   INTEGRATION_CLIENT_PASSWORD=<tu contraseña>
   ```
3. Backend (PHP/Laravel). Copia `backend/.env.example` a `backend/.env` y déjalo apuntando a tu base local: `DB_HOST=127.0.0.1`, `DB_PORT=5433`, `DB_DATABASE=nexocommerce_local`, `DB_USERNAME=nexo_backend`, `DB_PASSWORD=<DB_APP_PASSWORD de tu .env.local>`, `DB_SSLMODE=disable`, `MAIL_MAILER=log`, `APP_URL=http://127.0.0.1:8001` y `MULTIMEDIA_DISK=local` (con `MULTIMEDIA_PUBLIC_BASE_URL=http://127.0.0.1:8001/api/v1/multimedia/publico`). Deja vacías las variables de Google, SFTP y Mailtrap. Luego, desde `backend/`:
   ```bash
   composer install
   php artisan key:generate
   DB_USERNAME=nexo_admin DB_PASSWORD=<DB_ADMIN_PASSWORD> php artisan migrate --force
   docker exec nexocommerce-local-database-1 sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -c "GRANT nexo_app TO nexo_backend"'
   set -a; . ../.env.local; set +a
   php artisan db:seed --class=IntegrationDemoSeeder --no-interaction
   php artisan serve --port=8001
   ```
   El seeder crea catálogo, productos, stock y las cuentas ADMIN y CLIENT de arriba. Se puede repetir sin duplicar datos.
4. Frontend, desde `frontend-web/`:
   ```bash
   printf 'VITE_API_URL=/api/v1\nAPI_PROXY_TARGET=http://127.0.0.1:8001\n' > .env
   npm ci
   npm run dev
   ```
   Abre `http://127.0.0.1:5173`.

Los archivos `.env`, `.env.local` y `backend/.env` están ignorados por git. **No los subas ni compartas las contraseñas.**

## 3. Ramas y flujo de trabajo

| Rama | Quién | Se crea desde |
|---|---|---|
| `feat/desarrollo` | Base común de integración | `main` |
| `frontend-web/tienda` | Zona A (tienda del cliente) | `feat/desarrollo` |
| `frontend-web/admin` | Zona B (panel admin y cuenta) | `feat/desarrollo` |

- Los nombres empiezan por `frontend-web/` a propósito: el CI (`.github/workflows/frontend-ci.yml`) corre en cada push a ramas `frontend-web/**` y valida lint, pruebas y build.
- **Cada quien hace push solo a su rama.** Nunca a la del otro, nunca a `main`.
- Cuando una pantalla esté lista, abre un **pull request de tu rama hacia `feat/desarrollo`**. El otro lo revisa. Al final, `feat/desarrollo` se integra a `main` con otro pull request.
- Haz commits pequeños (uno por pantalla o por cambio) y PRs cortos y frecuentes. Los conflictos pequeños y seguidos son fáciles; uno grande al final no.
- **Rutina diaria:** al empezar el día y antes de cada PR, trae lo nuevo:
  ```bash
  git fetch origin
  git merge origin/feat/desarrollo
  ```

## 4. Tus tareas (zona A)

Trabaja pantalla por pantalla y haz un commit por pantalla.

| Pantalla | Qué mejorar |
|---|---|
| Inicio (`HomePage` y `components/home/`) | Jerarquía visual del hero, secciones de categorías, destacados, personalización y beneficios; ritmo de espaciado entre secciones |
| Catálogo (`CatalogPage`, `components/catalog/`) | Tarjetas de producto, filtros, buscador, paginación; estados de carga, vacío y error |
| Detalle de producto (`ProductDetailPage`) | Galería, información, personalización, productos relacionados |
| Repostería, Detalles, Sublimación | Héroes, rejillas de producto y consistencia entre las tres secciones |
| Carrito (`CartPage`, `components/cart/`) | Lista de ítems, resumen, avisos de precio cambiado o sin stock |
| Checkout (`CheckoutPage`, `components/checkout/`) | Formulario de entrega, resumen, selector de pago, confirmación |
| Páginas informativas (`pages/info/`) | Presentación de Envíos, Preguntas frecuentes, Contacto, Privacidad y Términos |
| Cabecera y pie | Navegación en móvil, buscador, contador del carrito, columnas del pie |
| `NotFoundPage` | Pantalla 404 |

Criterios comunes a todas: espaciado y tipografía coherentes con los tokens de `index.css`; que se vea bien en móvil (320 px), tableta y escritorio; foco visible con teclado, `aria-label` en botones de solo ícono y contraste suficiente; estados de carga, vacío y error con `RequestState`; íconos animados con `IconoVivo` donde aporten.

## 5. Qué archivos son tuyos

Edita libremente **solo** estos:

| Tipo | Archivos (dentro de `frontend-web/src/`) |
|---|---|
| Páginas | `pages/home/`, `pages/catalog/`, `pages/bakery/`, `pages/details/`, `pages/sublimation/`, `pages/cart/`, `pages/checkout/`, `pages/info/`, `pages/NotFoundPage.tsx` |
| Componentes | `components/home/`, `components/catalog/`, `components/bakery/`, `components/details/`, `components/sublimation/`, `components/cart/`, `components/checkout/` |
| Cabecera y pie | `components/common/Header.tsx`, `components/common/Footer.tsx`, `components/common/FloatingCartButton.tsx` (solo los usa `layouts/PublicLayout.tsx`) |
| Layout | `layouts/PublicLayout.tsx` |
| Carrito | `hooks/useCart.ts`, `contexts/CartContext.ts`, `contexts/CartProvider.tsx` (y su test) |
| Servicios | `services/cartService.ts`, `productsService.ts`, `productsRepository.ts`, `categoriesService.ts`, `categoriesRepository.ts`, `personalizationService.ts` |
| Utilidades | `utils/categoryTree.ts`, `utils/imagenProducto.ts` |
| Imágenes | `assets/*-placeholder.svg`, `assets/hero-placeholder.svg` |

## 6. Qué archivos son del otro (no los toques)

`pages/admin/`, `pages/orders/`, `pages/perfil/`, `pages/notifications/`, `pages/auth/`, `components/admin/`, `components/account/`, `components/auth/` (incluido `AuthLayout.tsx`), `layouts/AdminLayout.tsx`, `layouts/AdminArea.tsx`, `contexts/AdminContext.tsx`, `contexts/adminResources.ts`, `contexts/AuthContext.tsx`, `hooks/useAdminQueryFilter.ts`, `hooks/useAuth.ts`, `services/adminService.ts`, `services/authService.ts`, `services/authRepository.ts`, `services/notificationsService.ts`, `services/notificationsRepository.ts`, `data/adminQuickAccess.ts`.

Si necesitas un cambio ahí, pídeselo a tu compañero o a quien lo revise en el PR.

## 7. Archivos compartidos (los dos los usan)

Aquí es donde se producen los choques. Reglas:

| Archivo o carpeta | Regla |
|---|---|
| `routes/AppRouter.tsx` | Cada uno agrega rutas solo en su parte. Las tuyas van dentro del bloque `<Route element={<PublicLayout />}>` (rutas públicas de la tienda). Los `lazy` van con los `lazy(...)` de páginas de la tienda (los de arriba, antes de `PerfilPage`). Cambios mínimos, solo líneas nuevas. |
| `index.css` (tokens `@theme`) | Solo **agrega** tokens nuevos al final. No renombres ni cambies los existentes: afecta a las dos zonas. |
| `package.json` y `package-lock.json` | Una dependencia nueva va en un commit aparte y se avisa al otro. Si hay conflicto en el lock, mira la sección 8. |
| `components/common/` (`BackButton`, `Dialog`, `ConfirmDialog`, `RequestState`, `PasswordInput`, `CargandoPagina`, `ErrorBoundary`) | Los usan las dos zonas (`BackButton` aparece en más de diez pantallas). **No cambies props ni comportamiento existente.** Si necesitas una variante, crea un componente nuevo o una prop opcional cuyo valor por defecto sea el actual. Un cambio visual global se avisa antes. |
| `components/icons/` y `IconoVivo.tsx` | Solo agrega archivos nuevos. No edites los existentes. |
| `hooks/useAsync.ts`, `utils/formatPrice.ts`, `utils/validation.ts`, `types/`, `services/api.ts`, `services/ordersService.ts`, `services/paymentsService.ts`, `storage/`, `config/app.ts`, `public/`, `assets/logo.png`, `vite.config.ts`, `eslint.config.js` | Cambia solo si es imprescindible, en un commit aparte, y avisa al otro. (`ordersService` y `paymentsService` los usan el checkout de la tienda y los pedidos de la cuenta.) |

Consejo: **agregar archivos nuevos casi nunca genera conflicto; editar los mismos archivos sí.** Ante la duda, crea un archivo nuevo.

## 8. Si hay un choque (conflicto de git)

Un conflicto aparece cuando los dos tocaron las mismas líneas de un archivo. Con las zonas debería ser raro y limitarse a los archivos compartidos de arriba (sobre todo `AppRouter.tsx`, `index.css` y `package-lock.json`).

1. Trae lo nuevo a **tu rama** (nunca resuelvas directamente en `feat/desarrollo`):
   ```bash
   git fetch origin
   git merge origin/feat/desarrollo
   ```
2. Si git avisa de conflictos, mira cuáles son:
   ```bash
   git status
   ```
   Los archivos en conflicto salen como `both modified`.
3. Abre cada uno y busca las marcas:
   ```
   <<<<<<< HEAD
   (tus cambios)
   =======
   (cambios del otro)
   >>>>>>> origin/feat/desarrollo
   ```
   - Si los cambios son de **zonas distintas** (lo normal en `AppRouter.tsx` e `index.css`), **conserva los dos** y borra las marcas.
   - Si es un archivo de la zona del otro, **no lo resuelvas a tu favor**: escríbele y acuerden quién lo arregla.
4. Marca el archivo como resuelto y cierra el merge:
   ```bash
   git add <archivo>
   git commit
   ```
5. **`package-lock.json`:** no lo edites a mano. Toma la versión que llega y regenérala:
   ```bash
   git checkout --theirs package-lock.json
   npm install
   git add package-lock.json
   ```
6. Comprueba que todo sigue bien antes de subir (desde `frontend-web/`):
   ```bash
   npm run lint && npm run test && npm run build
   git push
   ```
7. Si el merge se complica y quieres empezar de nuevo: `git merge --abort`.

**Orden de integración:** se integra primero el PR que esté listo. El segundo hace `git merge origin/feat/desarrollo` en su rama, resuelve ahí los conflictos y recién entonces se integra.

**No hagas:** `git push --force`, `git reset --hard` sobre ramas compartidas, ni reformatear archivos que no son tuyos.

## 9. Checklist antes de abrir un PR

- [ ] Hiciste `git merge origin/feat/desarrollo` y no quedan conflictos.
- [ ] Desde `frontend-web/`: `npm run lint`, `npm run test` y `npm run build` pasan (es lo mismo que corre el CI).
- [ ] Solo tocaste archivos de tu zona; los compartidos, con cambios mínimos y avisados.
- [ ] Revisaste las pantallas en móvil, tableta y escritorio.
- [ ] El diff no incluye `.env`, contraseñas ni archivos generados (`dist/`, `node_modules/`).
- [ ] Mensajes de commit claros y en español.
