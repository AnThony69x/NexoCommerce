# Acuerdo: sistema de validaciones y manejo de errores del frontend

**Estado: ACORDADO en lo esencial por las dos zonas (versión 2). Pendiente: que la zona B marque su casilla (sección 10).**
La versión 2 incorpora las observaciones de la auditoría de la zona B.

**Por qué:** la tienda (zona A) y el panel con la cuenta (zona B) deben validar igual y mostrar los errores igual. Si cada zona lo resuelve por separado, el mismo dato se aceptaría en una pantalla y se rechazaría en otra, con mensajes distintos.

## 1. Qué se pide

- Validar **todo** lo que el usuario escribe o sube: nombre, correo, teléfono, cédula, dirección, contraseña, cantidades, montos, fechas, textos libres, búsquedas y archivos.
- Llevar bien los errores: de validación, del servidor, de negocio y de red.
- Mostrarlos al usuario de forma clara y siempre igual en toda la aplicación.

## 2. Una sola fuente de reglas

| Qué | Dónde | Quién la edita |
|---|---|---|
| Reglas de validación | `frontend-web/src/utils/validaciones/` (archivos nuevos) | Se crea en un PR único de la zona A; después, cambios solo por PR con revisión del otro |
| Componentes de formulario y de error | `frontend-web/src/components/formularios/` (archivos nuevos) | Igual que arriba |
| Regla vieja `utils/validation.ts` | Se mantiene mientras alguien la use | Cada zona la reemplaza cuando migre; al final se elimina |

Contrato de cada validador: recibe el valor y devuelve `true` si es válido o un **mensaje en español** si no (formato `validate` de React Hook Form). Los mensajes dicen qué pasó y cómo arreglarlo.

## 3. Reglas por campo

La columna **¿Quién la impone?** distingue lo que el servidor garantiza de lo que solo valida el frontend. Una regla "solo frontend" mejora la experiencia, pero **no protege** nada: el servidor puede aceptar otros valores.

| Campo | Regla | ¿Quién la impone? |
|---|---|---|
| Nombre de persona | 2 a 150 caracteres; solo letras (con tildes y ñ), espacios, punto, guion y apóstrofo; sin números; al menos 2 letras. Se normalizan los espacios | Backend solo el máximo de 150; el formato es **solo frontend** |
| Correo | Sin espacios, formato válido, máximo 150, se guarda en minúsculas. Obligatorio en registro y login; **opcional** donde el backend no lo exige | Backend: `email`, `max:150`, minúsculas; la obligatoriedad depende del endpoint |
| Teléfono | **Primero se valida lo escrito** (solo números, espacios, `+`, paréntesis y guiones; `+` solo al inicio) y **después se normaliza** (sin espacios, guiones ni paréntesis). De 7 a 15 dígitos | BD: `CHECK ^\+?[0-9]{7,15}$` **solo en `auth.usuarios.telefono`**. En pedidos y tienda la BD solo limita a 20 caracteres; ahí el formato es **solo frontend** |
| Cédula (Ecuador) | 10 dígitos, provincia 01–24 o 30, tercer dígito menor a 6, dígito verificador (módulo 10) | **Solo frontend**: no existe en el backend, la BD ni el contrato de la API |
| RUC (Ecuador) | 13 dígitos; persona natural, sociedad privada o pública según el tercer dígito | **Solo frontend**: ídem |
| Contraseña | Mínimo 8 caracteres; máximo **72 bytes** (límite de bcrypt; se mide con `TextEncoder`, no con `length`, porque tildes y emojis ocupan más de un byte); confirmación igual | Backend: `min:8` y `confirmed`. El máximo de 72 bytes es **solo frontend** |
| Dirección | 5 a 255 caracteres, con al menos una letra, sin caracteres de control | Backend solo `max:255`; el resto es **solo frontend** |
| Indicaciones / comentarios | Hasta 2000 caracteres, sin caracteres de control; contador visible | **Solo frontend** (el backend no impone el máximo) |
| Búsqueda | Se limpia y se corta a 100 caracteres | **Solo frontend** |
| Referencia de pago | 1 a 255, sin quedar vacía ni solo con espacios; letras, números y `. _ - / # :` | Backend: obligatoria con método PASARELA y `max:255`; el formato de caracteres es **solo frontend** |
| Cantidad | Entero de 1 a 99 y, si hay stock, no más que el stock | Backend valida stock; el tope de 99 es **solo frontend** |
| Monto | Dos decimales (`24.00`), mayor a cero | Backend: `^(0\|[1-9]\d{0,7})\.\d{2}$` |
| Fecha de entrega | Válida y con al menos 3 días de anticipación | Backend acepta desde hoy; los 3 días son **solo frontend** |
| Archivos | JPG, PNG o WebP (PDF solo en comprobantes); máximo 5 MB; la extensión debe coincidir con el tipo | Backend: `mimes`, `max:5120` |

## 4. Cómo se muestran los errores (igual en todo el sitio)

1. **Junto al campo**, debajo, en rojo, en español claro. Nunca solo con color: siempre con texto.
2. Accesibilidad: el campo lleva `aria-invalid` y `aria-describedby` apuntando al mensaje, y el mensaje usa `role="alert"`.
3. **Cuándo validar:** al salir del campo (primera vez) y al enviar; después, mientras se corrige, en cada cambio.
4. Al enviar con errores, el **foco va al primer campo con error**. En formularios largos hay además un resumen arriba con enlaces a cada campo.
5. **Errores del servidor (422):** se pegan al campo que corresponda, **incluidos los campos anidados** (por ejemplo `items.0.cantidad`). Los que no tienen campo van al resumen.
6. **Errores de negocio** (precio cambiado, sin stock, etc.): mensaje propio con la acción clara ("Revisa el total y confirma de nuevo").
7. **Errores de red o del servidor (500):** mensaje propio y botón de reintentar.
8. **401:** se distingue entre dos casos (sección 5).
9. **Nunca se pierde lo que el usuario escribió** por un error.
10. Mensajes en tono amable, sin tecnicismos ni códigos.

## 5. Manejo de errores de la API

- El cliente HTTP convierte los fallos en `ApiError` (`types/api.ts`) con `status`, `message`, `errors` por campo y `codigoError`. **No cambia.**
- Un solo módulo, `utils/validaciones/errores.ts`, decide el mensaje final para el usuario:
  - `mensajeDeError(error)`: prioriza el código de negocio, luego el estado HTTP, luego el mensaje del backend.
  - `aplicarErroresServidor(setError, error, mapa)`: pasa los errores 422 a los campos del formulario. Soporta **rutas anidadas** (`items.0.cantidad`) y que varios nombres del backend apunten al mismo campo.
- **401 de login frente a sesión expirada** (cambio en `services/api.ts`, archivo compartido):
  - Hoy cualquier 401 borra el token y emite el evento global de sesión expirada, incluso cuando el login falla por credenciales incorrectas.
  - Propuesta: en `/auth/login`, `/auth/registro` y `/auth/oauth` el 401 **no** cierra la sesión y se muestra como "correo o contraseña incorrectos". En el resto de rutas sigue siendo sesión expirada.
- Ninguna pantalla muestra `error.message` crudo ni el texto en inglés de Laravel sin pasar por este módulo.

## 6. Componentes comunes (`components/formularios/`)

| Componente | Para qué | Propiedades |
|---|---|---|
| `CampoFormulario` | Etiqueta + control + ayuda + error, con los atributos de accesibilidad ya puestos | `id`, `etiqueta`, `error`, `ayuda`, `obligatorio`, `children` |
| `AlertaError` | Aviso de error arriba del formulario, con lista de errores y reintento | `titulo`, `mensaje`, `errores`, `onReintentar` |

Los dos usan los tokens de color y tipografía de `index.css`, así que se ven igual en la tienda y en el panel.

## 7. Reparto de trabajo e integración

| Quién | Qué hace |
|---|---|
| **Zona A** | Prepara el **núcleo** (`utils/validaciones/` + `components/formularios/` + pruebas) y el cambio de `services/api.ts` (401), en **un PR único** (rama `frontend-web/validaciones`) hacia `feat/desarrollo` |
| **Zona B** | Revisa y aprueba ese PR antes de integrarlo; después adopta el núcleo en sus formularios (registro, login, perfil y panel) |
| **Zona B** | Corrige el cambio de contraseña del perfil (enviar `password_nueva_confirmation`, que el backend exige con `confirmed`) y agrega su prueba de regresión |
| **Zona B** | Abre un **PR independiente** que agrega `feat/desarrollo` a `pull_request.branches` de `.github/workflows/frontend-ci.yml` (hoy el CI solo valida PR hacia `main` y `integration/**`) |

Pasos:

1. PR del núcleo desde una **rama aparte, `frontend-web/validaciones`** (creada desde `feat/desarrollo`, con solo los archivos del núcleo) hacia `feat/desarrollo`. Son archivos nuevos, salvo `services/api.ts`. Así la revisión no mezcla el rediseño de la tienda.
2. La zona B revisa, aprueba y se integra; después los dos traen los cambios (`git merge origin/feat/desarrollo`).
3. Cada zona adopta el núcleo en sus propios formularios, a su ritmo.
4. Cambios futuros al núcleo: por PR, avisando al otro. Nadie edita las reglas en silencio.
5. Pruebas unitarias de cada validador y de los dos componentes, en el mismo PR.

## 8. Hallazgos verificados en el código

1. `utils/validation.ts` acepta teléfonos con espacios y paréntesis, pero la BD exige `^\+?[0-9]{7,15}$` en `auth.usuarios.telefono`: registro y perfil pueden fallar en el servidor. (Zona B.)
2. El backend solo limita el teléfono a `max:20` y el nombre a `max:150`, sin formato: la validación fuerte depende del frontend.
3. La **cédula no existe** en el backend, la BD ni el contrato de la API. Si hace falta guardarla, es un cambio de backend y BD a pedir aparte.
4. La regla de **3 días de anticipación** solo existe en el frontend; el backend acepta desde hoy.
5. La interfaz muestra un texto genérico en los errores 422, aunque el backend manda el detalle por campo.
6. **Cambio de contraseña del perfil:** el backend exige `password_nueva_confirmation` (`confirmed`) y `authService.cambiarPassword` no la envía. (Zona B; la corrige la zona B.)
7. **CI:** los PR solo se validan hacia `main` y `integration/**`, no hacia `feat/desarrollo`. (PR independiente de la zona B.)
8. **401 de login:** hoy se trata como sesión expirada (ver sección 5). Se corrige en el PR del núcleo.
9. Hay un **borrador del núcleo** en `frontend-web/src/utils/validaciones/` (sin pruebas todavía) que se ajusta a esta versión del acuerdo.

## 9. Cambios de la versión 2 respecto al borrador

- Contraseña: máximo 72 **bytes**, no caracteres.
- Teléfono: se valida lo escrito antes de normalizar, y el `CHECK` de la BD se reconoce como propio de usuarios.
- Nueva columna "¿Quién la impone?" en las reglas por campo.
- Errores 422 con campos anidados.
- Distinción entre el 401 de login y la sesión expirada.
- Reparto de trabajo, incluido el PR independiente del CI y la corrección del cambio de contraseña.

## 9b. Aclaraciones tras la revisión del PR #27 (versión 2.1)

- **Máximo de 2.000 caracteres en comentarios:** es una regla **solo del frontend** (el backend no la impone). Las búsquedas administrativas no se recortan en silencio.
- **Opcionalidad por operación:** el teléfono es obligatorio en el registro y opcional en la tienda cuando la persona no lo necesita; el correo limita a 150 caracteres y es obligatorio en registro y login, pero opcional donde el backend no lo exige. Login no exige formato (lo decide el servidor).
- **Mensajes seguros (política única, por catálogo):** ningún texto del servidor llega a la pantalla. `ApiError.message` sale del interceptor de `services/api.ts` con un texto del catálogo `utils/validaciones/mensajes.ts` según `codigo_error`, o el texto del flujo de acceso, o el genérico del estado HTTP; `mensajeDeError` usa el mismo catálogo. En los 422 se conservan las claves de los campos y cada mensaje se reemplaza por el del catálogo si coincide con un texto propio del backend, o por "El valor ingresado no es válido.". No se filtra por palabras ni por longitud. Si el backend agrega un código o un mensaje propio nuevo, se agrega al catálogo.
- **Mínimo de contraseña:** 8 **caracteres Unicode** (igual que `min:8` de Laravel, que usa `mb_strlen`), no unidades UTF-16; el máximo sigue siendo 72 **bytes**.
- **Teléfono:** se valida el valor original, sin recortarlo, con separadores explícitos (solo espacio, paréntesis y guion; ni puntos, ni tabulaciones, ni saltos de línea) y con un `+` solo como primer carácter; después se normaliza y se comprueba `^\+?[0-9]{7,15}$`.
- **401 por ruta exacta:** los accesos son `/auth/login`, `/auth/registro` y `/auth/oauth` resueltos contra la base efectiva de Axios (`config.baseURL`), con el mismo origen (una URL absoluta de otro servidor no cuenta) y también sin barra inicial. Una ruta distinta con el mismo final sí expira la sesión. El texto de registro y OAuth no habla de contraseña.
- **Errores 422:** varios errores hacia el mismo control se juntan en un solo mensaje, y los alias simultáneos no se pisan.
- **Cédula y RUC:** heurística histórica (módulo 10 y 11) sin contrato de persistencia; no se usa para bloquear.

- **Teléfono por formulario:** el **Registro** admite solo un celular ecuatoriano, **opcional**: prefijo `+593` fijo y 9 dígitos que empiezan con 9, sin el 0 inicial (se envía como `+593…`). El **Perfil** admite además fijos e internacionales (`validarTelefono`, 7 a 15 dígitos). Es una decisión de producto, no una incompatibilidad con el backend.
- **Correo:** no se filtra al escribir, ni en Login ni en Registro. Se conserva lo escrito o pegado, se valida (errores al salir del campo y luego en vivo; los espacios interiores y los caracteres no admitidos se rechazan, no se eliminan) y se normaliza solo al enviar, sin quitar caracteres válidos.
- **Filtros de escritura:** solo para nombre y teléfono de Registro; bloquean la tecla, nunca alteran lo pegado.

## 10. Puntos acordados

- [x] Una sola ubicación del núcleo: `utils/validaciones/` y `components/formularios/`.
- [x] Reglas por campo de la sección 3 (con la columna de quién las impone).
- [x] Reglas de presentación de errores de la sección 4.
- [x] Flujo de integración y reparto de la sección 7.
- [x] Teléfono: se valida lo escrito y después se normaliza.
- [x] Contraseña: máximo 72 bytes.
- [x] Cédula y RUC: solo validador en el frontend; el campo en el backend queda pendiente.

Acuerdo de la zona A: ☑  ·  Acuerdo de la zona B: ☑
