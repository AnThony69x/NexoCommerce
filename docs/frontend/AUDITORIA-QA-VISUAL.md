# Auditoría QA visual — visitante, cliente y administrador

Fecha: 2026-12-07. Base: `feat/desarrollo` más las ramas de tienda pendientes (#44 a #47). Revisión hecha sobre el sitio local (`localhost:5173`) con el backend local y los datos de demostración.

## 1. Cómo se hizo

- Chrome sin ventana, iniciando sesión por la interfaz real como **cliente** y como **administrador**, y como visitante sin sesión.
- **33 pantallas** capturadas a **1440 px** (escritorio) y **390 px** (celular), con medidas automáticas por pantalla: desbordes horizontales, imágenes rotas, controles sin nombre accesible, textos menores de 12 px, encabezados `h1` y mensajes de consola.
- Lectura visual de las capturas. **No** se probó con lectores de pantalla, con navegador distinto de Chrome ni con datos reales; el movimiento se capturó con "reducir movimiento" activo.

## 2. Resultado de las medidas automáticas

| Medida | Resultado |
|---|---|
| Desborde horizontal de la página (390 y 1440 px) | **0 pantallas** |
| Imágenes rotas | **0** |
| Controles sin nombre accesible (medida aproximada) | **0** |
| Errores de consola | **0** (solo el aviso de "movimiento reducido", provocado por la propia captura) |
| Pantallas con un solo `h1` | todas, salvo la 404 (sin `h1`) |
| Textos menores de 12 px | administración: 4 por pantalla (barra lateral) y 15 en Categorías (etiquetas); cliente: 8 en Notificaciones; acceso y registro: 1 |

## 3. Hallazgos

Prioridad: **P1** = muestra información incorrecta o bloquea una tarea; **P2** = mejora clara de uso o consistencia; **P3** = pulido. «Dueño» según el reparto vigente (`FLUJO-DE-TRABAJO.md`): *Visual* = UI/UX, *Lógica* = lógica e integración.

### Cliente

| # | Prio | Hallazgo | Dueño |
|---|---|---|---|
| C1 | **P1** | **Mis pedidos muestra «0 artículos»** en cada pedido y «ARTÍCULOS 0» en el resumen. `MisPedidosPage` suma `pedido.detalles`, y el listado llega sin detalles. El cliente ve un dato falso. Solución mínima: ocultar el conteo cuando no hay detalles; la solución completa es que el listado los incluya. | Lógica (y backend) |
| C2 | P2 | **Número de pedido distinto según el rol:** el cliente ve «#9» y el administrador «PED-00009». Conviene un solo formato. | Lógica |
| C3 | P2 | **Fechas con tres formatos:** «2026-12-11» (Mis pedidos), «6 dic 2026, 9:00 p. m.» (Notificaciones, Pagos) y «11 dic 2026» (Dashboard). Un solo formateador de fechas. | Visual |
| C4 | P2 | **Contacto vacío:** la página dice «Muy pronto publicaremos aquí nuestros datos de contacto» y el pie solo trae horarios. Los datos salen de Configuración de tienda, que tiene teléfono, correo y dirección vacíos. **No es un fallo de código: faltan los datos.** | Datos |
| C5 | P2 | **Carrito:** la categoría de cada producto aparece como «Producto» (marcador genérico) y el botón de restar usa «-» mientras el detalle usa «−». | Visual |
| C6 | P3 | **Botón flotante del carrito** tapa el texto del pie de página en la esquina inferior derecha. | Visual |
| C7 | P3 | **Páginas informativas** (Envíos, Preguntas, Contacto, Términos): tarjeta estrecha y mucho espacio vacío antes del pie. | Visual |
| C8 | P3 | **Catálogo:** el botón «Ver y personalizar» junto al nombre apretuja la tarjeta en tres columnas y hace saltar el nombre a dos líneas. | Visual |
| C9 | P3 | **Notificaciones:** cuatro avisos idénticos («Pedido creado») sin enlace al pedido; etiquetas de 10 px. | Visual + Lógica |
| C10 | P3 | **Imágenes repetidas** en Repostería y Catálogo: son datos de demostración. | Datos |

### Administrador

| # | Prio | Hallazgo | Dueño |
|---|---|---|---|
| A1 | P2 | **Tablas en celular:** a 390 px las columnas de estado y acciones quedan recortadas («PEN», «APR») y hay que desplazar de lado. No hay vista en tarjetas. | Visual |
| A2 | P2 | **Etiquetas sin pulir:** «EN_PREPARACION» (con guion bajo), «PASARELA» y «TRANSFERENCIA» en mayúsculas, «SUBLIMACION» sin tilde. `AdminStatusBadge` ya acepta una etiqueta, pero no se usa. | Visual |
| A3 | P2 | **Acciones como enlaces de texto apilados** («Ver detalle / Aprobar / Rechazar»): zonas de clic pequeñas y «Aprobar» y «Rechazar» pegadas, en una acción sobre dinero. | Visual |
| A4 | P2 | **Publicaciones** muestra el archivo como «#9» en vez de una miniatura. **Multimedia** usa recuadros «PDF» y «Sin vista previa» pequeños y mucha metadata por tarjeta. | Visual |
| A5 | P2 | **Producción:** lista de 4.646 px sin paginación ni filtro por fecha. | Visual + Lógica |
| A6 | P2 | **Configuración:** los selectores de color traen morado, rosa y naranja que no son los de la marca; el logo y el favicon se piden como ruta de texto en vez de elegir un archivo. | Visual + Lógica |
| A7 | P3 | **Dashboard:** el título «Panel de administración» aparece dos veces (barra superior y tarjeta); en celular la barra superior pasa a dos líneas. | Visual |
| A8 | P3 | **Productos:** las acciones apiladas hacen filas muy altas; el stock muestra «—» para tortas y sublimación. **Usuarios:** columna «Teléfono» vacía en todas las filas. | Visual |
| A9 | P3 | **Etiquetas de 10 px** («Principal», «Subcategoría») y subtítulos de la barra lateral. | Visual |

### Lo que está bien

- Navegación del cliente y del administrador coherente; menú lateral del administrador con grupos claros y menú desplegable en celular.
- Estados con color y texto (no solo color), tarjetas del Dashboard legibles, formularios del cliente con ayudas y errores junto al campo.
- Sin desbordes, sin imágenes rotas y consola limpia en las 33 pantallas, en escritorio y en celular.
- Acceso, registro y 404 cuidados.

## 4. Orden propuesto

1. **C1** (dato falso al cliente). La mitad visual es ocultar el conteo vacío; el resto lo cierra Lógica.
2. **Datos reales** de la tienda en Configuración (C4): contacto, envíos y dominio. Sin esto, Contacto sigue «Muy pronto».
3. **Administración, visual**, cuando se integren los PR de V1 a V4: A2 y A3 (barato y visible), luego A1, A4 y A7, y al final A5 y A6.
4. **Cliente, pulido**: C3 con un formateador único, C5, C6, C7 y C8.
5. **C2** (formato del número de pedido) se acuerda con Lógica antes de tocarlo.

## 5. Límites de esta auditoría

- Solo Chrome, sin lector de pantalla ni teclado manual; las medidas de accesibilidad son aproximadas.
- Los estados de error (red caída, 422, producto agotado) no se forzaron; se cubren con pruebas.
- Las pantallas de administración de Productos, Categorías, Publicaciones y Producción en los PR #42 y #43 rehacen solo sus formularios, así que los hallazgos de tablas siguen vigentes tras integrarlos.
