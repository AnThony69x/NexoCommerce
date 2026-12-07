# Acuerdo: sistema de validaciones y manejo de errores del frontend

**Estado: BORRADOR para acordar entre las dos personas del frontend (zona A, tienda, y zona B, panel admin y cuenta).**
Nadie aplica nada de esto hasta que los dos marquen el acuerdo (sección 9).

**Por qué:** la tienda y el panel deben validar igual y mostrar los errores igual. Si cada zona resuelve esto por separado, el mismo dato (por ejemplo, un teléfono) se aceptaría en una pantalla y se rechazaría en otra, con mensajes distintos. Conviene fijar las reglas una sola vez, antes de que los dos avancen.

## 1. Qué se pide

- Validar **todo** lo que el usuario escribe o sube: nombre, correo, teléfono, cédula, dirección, contraseña, cantidades, montos, fechas, textos libres, búsquedas y archivos.
- Llevar bien los errores: de validación, del servidor, de negocio y de red.
- Mostrarlos al usuario de forma clara y siempre igual en toda la aplicación.

## 2. Una sola fuente de reglas

| Qué | Dónde | Quién la edita |
|---|---|---|
| Reglas de validación | `frontend-web/src/utils/validaciones/` (archivos nuevos) | Se crea en un PR único; después, cambios solo por PR con revisión del otro |
| Componentes de formulario y de error | `frontend-web/src/components/formularios/` (archivos nuevos) | Igual que arriba |
| Regla vieja `utils/validation.ts` | Se mantiene mientras alguien la use | Cada zona la reemplaza cuando migre; al final se elimina |

Contrato de cada validador: recibe el valor y devuelve `true` si es válido o un **mensaje en español** si no (es el formato `validate` de React Hook Form). Los mensajes dicen qué pasó y cómo arreglarlo.

## 3. Reglas por campo (propuesta)

Todas respetan lo que ya impone el backend (`FormRequest`) y la base de datos, para que lo que pasa en el navegador no rebote en el servidor.

| Campo | Regla | Origen |
|---|---|---|
| Nombre de persona | 2 a 150 caracteres; solo letras (con tildes y ñ), espacios, punto, guion y apóstrofo; sin números; al menos 2 letras. Se normalizan los espacios | Backend: `max:150` |
| Correo | Obligatorio, sin espacios, formato válido, máximo 150, se guarda en minúsculas | Backend: `email`, `max:150`, minúsculas |
| Teléfono | De 7 a 15 dígitos, `+` opcional solo al inicio. Se aceptan espacios, guiones y paréntesis al escribir y se **normalizan antes de enviar** | BD: `CHECK ^\+?[0-9]{7,15}$` |
| Cédula (Ecuador) | 10 dígitos, provincia 01–24 o 30, tercer dígito menor a 6, dígito verificador (módulo 10) | Frontend; el backend no la guarda aún |
| RUC (Ecuador) | 13 dígitos; persona natural, sociedad privada o pública según el tercer dígito | Frontend; ídem |
| Contraseña | Mínimo 8 caracteres; máximo 72 (límite de bcrypt); confirmación igual | Backend: `min:8`, `confirmed` |
| Dirección | 5 a 255 caracteres, con al menos una letra, sin caracteres de control | Backend: `max:255` |
| Indicaciones / comentarios | Hasta 2000 caracteres, sin caracteres de control; contador visible | Backend |
| Búsqueda | Se limpia y se corta a 100 caracteres | Frontend |
| Referencia de pago | 4 a 255; letras, números y `. _ - / # :` | Backend: `max:255` |
| Cantidad | Entero de 1 a 99 y, si hay stock, no más que el stock | Negocio |
| Monto | Dos decimales (`24.00`), mayor a cero | Backend: `^(0\|[1-9]\d{0,7})\.\d{2}$` |
| Fecha de entrega | Válida y con al menos 3 días de anticipación | Negocio (hoy solo se valida en el frontend) |
| Archivos | JPG, PNG o WebP (PDF solo en comprobantes); máximo 5 MB; la extensión debe coincidir con el tipo | Backend: `mimes`, `max:5120` |

## 4. Cómo se muestran los errores (igual en todo el sitio)

1. **Junto al campo**, debajo, en rojo, en español claro. Nunca solo con color: siempre con texto.
2. Accesibilidad: el campo lleva `aria-invalid` y `aria-describedby` apuntando al mensaje, y el mensaje usa `role="alert"`.
3. **Cuándo validar:** al salir del campo (primera vez) y al enviar; después, mientras se corrige, en cada cambio.
4. Al enviar con errores, el **foco va al primer campo con error**. En formularios largos hay además un resumen arriba con enlaces a cada campo.
5. **Errores del servidor (422):** se pegan al campo que corresponda. Los que no tienen campo van al resumen.
6. **Errores de negocio** (precio cambiado, sin stock, etc.): mensaje propio con la acción clara ("Revisa el total y confirma de nuevo").
7. **Errores de red, sesión vencida o del servidor (500):** mensaje propio y botón de reintentar. En 401 se pide iniciar sesión sin perder lo escrito.
8. **Nunca se pierde lo que el usuario escribió** por un error.
9. Mensajes en tono amable, sin tecnicismos ni códigos.

## 5. Manejo de errores de la API

- El cliente HTTP ya convierte los fallos en `ApiError` (`types/api.ts`) con `status`, `message`, `errors` por campo y `codigoError`. **No se cambia.**
- Un solo módulo, `utils/validaciones/errores.ts`, decide el mensaje final para el usuario:
  - `mensajeDeError(error)`: prioriza el código de negocio, luego el estado HTTP, luego el mensaje del backend.
  - `aplicarErroresServidor(setError, error, mapa)`: pasa los errores 422 a los campos del formulario.
- Ninguna pantalla muestra `error.message` crudo ni el texto en inglés de Laravel sin pasar por este módulo.

## 6. Componentes comunes (`components/formularios/`)

| Componente | Para qué | Propiedades |
|---|---|---|
| `CampoFormulario` | Etiqueta + control + ayuda + error, con los atributos de accesibilidad ya puestos | `id`, `etiqueta`, `error`, `ayuda`, `obligatorio`, `children` |
| `AlertaError` | Aviso de error arriba del formulario, con lista de errores y reintento | `titulo`, `mensaje`, `errores`, `onReintentar` |

Los dos usan los tokens de color y tipografía de `index.css`, así que se ven igual en la tienda y en el panel.

## 7. Cómo se integra sin chocar

1. **PR único del núcleo** (`utils/validaciones/` + `components/formularios/` + sus pruebas) desde `frontend-web/tienda` hacia `feat/desarrollo`. Son archivos nuevos: no chocan con nadie.
2. La otra persona **revisa y aprueba** ese PR. Con el merge hecho, los dos traen los cambios (`git merge origin/feat/desarrollo`).
3. **Cada zona adopta el núcleo en sus propios formularios**, a su ritmo: zona A en checkout, personalización y búsqueda; zona B en registro, login, perfil y formularios del panel.
4. Cambios futuros al núcleo: por PR, avisando al otro. Nadie edita las reglas en silencio.
5. Pruebas unitarias para cada validador y para los dos componentes, incluidas en el mismo PR.

## 8. Hallazgos verificados en el código (para decidir)

1. `utils/validation.ts` acepta teléfonos con espacios y paréntesis, pero la BD exige `^\+?[0-9]{7,15}$` en `auth.usuarios.telefono`: registro y perfil pueden fallar en el servidor. (Zona B.)
2. El backend solo limita el teléfono a `max:20` y el nombre a `max:150`, sin formato: la validación fuerte depende del frontend. Recomendable pedir al backend reglas de formato equivalentes.
3. La **cédula no existe** en el backend, la BD ni el contrato de la API. Si hace falta guardarla, es un cambio de backend y BD a pedir aparte.
4. La regla de **3 días de anticipación** para la entrega solo existe en el frontend; el backend acepta desde hoy.
5. Hoy la interfaz muestra un texto genérico en los errores 422, aunque el backend manda el detalle por campo.
6. Hay un **borrador del núcleo** ya escrito en `frontend-web/src/utils/validaciones/` (sin pruebas todavía). Sirve de punto de partida para esta discusión.

## 9. Puntos a acordar

Marcar cuando ambos estén de acuerdo:

- [ ] Una sola ubicación del núcleo: `utils/validaciones/` y `components/formularios/`.
- [ ] Las reglas por campo de la sección 3 (o sus cambios anotados aquí).
- [ ] Las reglas de presentación de errores de la sección 4.
- [ ] El flujo de integración de la sección 7 (PR único del núcleo, revisión cruzada).
- [ ] Teléfono: se normaliza antes de enviar (quitar espacios, guiones y paréntesis).
- [ ] Contraseña: máximo 72 caracteres.
- [ ] Cédula: solo validador en el frontend por ahora; el campo en backend queda pendiente.

Acuerdo de la zona A: ☐  ·  Acuerdo de la zona B: ☐
