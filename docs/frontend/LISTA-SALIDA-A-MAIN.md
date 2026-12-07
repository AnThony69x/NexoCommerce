# Lista de salida de `feat/desarrollo` a `main`

Documento de entrega para quien haga el paso a `main`. **Nada de esto se ejecuta desde la zona A**: `main` no se toca hasta que esta lista esté completa y las dos zonas confirmen.

Estado de partida: `feat/desarrollo` ya integra los PR #27 a #33 (núcleo de validaciones y errores, CI para PR, zona B inicial, tienda completa, SEO, animaciones diferidas, filtros de Login y Registro) y los PR #35 a #39 (pruebas de la tienda, validación de entrega y cantidad en el núcleo, accesibilidad básica, validador de imagen genérico y flujo de trabajo). Falta integrar las entregas V1, V2 y V3 de la zona B y lo que siga (V4 en adelante).

## 1. Estado del código
- [ ] `feat/desarrollo` al día con `main` (traer `main` a `feat/desarrollo`, no al revés, y resolver ahí cualquier conflicto).
- [ ] CI en verde en el último commit de `feat/desarrollo` (`frontend-ci` y `backend-ci`).
- [ ] Desde `frontend-web/`: `npx tsc -b`, `npm run lint` (0 errores), `npm run test` y `npm run build`.
- [ ] Sin archivos de entorno, claves, tokens ni datos de producción en el diff (`git diff main...feat/desarrollo --stat` y revisar los archivos de configuración).

## 2. Prueba de humo con el backend local
Backend en `:8001`, frontend en `:5173` (ver "Desarrollo local" en el `README.md` raíz). Cuentas del seeder `IntegrationDemoSeeder`; las contraseñas están en el archivo de credenciales locales que git ignora.

- [ ] **Registro:** nombre, correo y teléfono (`+593` y 9 dígitos) se aceptan; `3434` de nombre o `dsfasdf` de teléfono no se pueden teclear; el enlace de "términos y condiciones" abre `/terminos` en otra pestaña.
- [ ] **Login** con cliente y con administrador (el administrador entra a `/admin`).
- [ ] **Catálogo:** búsqueda, filtros, orden, paginación y detalle de un producto.
- [ ] **Carrito:** agregar, cambiar cantidad (tope de stock), eliminar con confirmación.
- [ ] **Checkout:** pedido con retiro y con domicilio; error 422 pegado a su campo; precio cambiado.
- [ ] **Pago** con referencia y con comprobante (imagen o PDF de hasta 5 MB).
- [ ] **Panel administrativo:** dashboard, productos, categorías, pedidos y pagos.
- [ ] En móvil (≈ 390 px) y en teclado: menú, filtros plegables y flujo de compra.

## 3. Pendientes que condicionan la salida
Decidir si cada uno se resuelve antes o se acepta y se documenta (detalle en `PENDIENTES-OTRAS-ZONAS.md`):

- [ ] Mensajes 422 del backend en inglés (`APP_LOCALE=en`).
- [ ] Regla de 3 días de anticipación solo en el frontend.
- [ ] Imágenes de producto sin redimensionar (≈ 2,3 MB).
- [ ] Pruebas del backend contra la BD real.
- [ ] PR #26 (Natalia): cerrado, rehecho o integrado.
- [ ] PR #34 (infraestructura): decidido.
- [ ] Datos reales de la tienda cargados (contacto, envíos, dominio e imagen para el SEO).
- [ ] Zona B: Productos y Categorías y el resto del panel sobre el núcleo de validaciones.

## 4. Revisión y aprobación
- [ ] Zona A confirma la tienda; zona B confirma administración y cuenta.
- [ ] PR `feat/desarrollo` → `main` abierto, revisado por las dos zonas, con **aprobación formal en GitHub** del que no es autor.
- [ ] Integración por el autor del PR, con el CI en verde.

## 5. Después de integrar
- [ ] Verificar el despliegue (`docs/COOLIFY_DEPLOYMENT.md`) y repetir la prueba de humo en el entorno real.
- [ ] Actualizar `PLAN-MEJORA-TIENDA.md` y borrar las ramas `frontend-web/*` ya integradas.
