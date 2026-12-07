# Guía de adopción del núcleo de validaciones

Para la zona B (registro, login, perfil, panel admin). Las reglas y su justificación están en `ACUERDO-VALIDACIONES.md`; aquí está **cómo usarlas**. El ejemplo real y completo es el checkout de la tienda (`components/checkout/DeliveryForm.tsx` y `pages/checkout/CheckoutPage.tsx`).

## 1. Qué hay y dónde

| Qué | Dónde |
|---|---|
| Validadores (devuelven `true` o el mensaje) | `src/utils/validaciones/` (se importa todo desde `utils/validaciones`) |
| Campo con etiqueta, ayuda y error accesibles | `components/formularios/CampoFormulario.tsx` |
| Aviso de error de formulario o sección | `components/formularios/AlertaError.tsx` |
| Errores de la API → mensajes y campos | `utils/validaciones/errores.ts` |

Los validadores son funciones puras: `validarTelefono('0991234567')` devuelve `true`; `validarTelefono('12ab')` devuelve el texto del error.

## 2. Un campo con React Hook Form

```tsx
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import { validarTelefono } from '../../utils/validaciones'

<CampoFormulario id="perfil-telefono" etiqueta="Teléfono" obligatorio
  ayuda="Solo números, por ejemplo 0991234567." error={errors.telefono?.message}>
  {(control) => (
    <input {...control} type="tel" autoComplete="tel" maxLength={20}
      {...register('telefono', { validate: (v) => validarTelefono(v) })}
      className={CLASE_CONTROL} />
  )}
</CampoFormulario>
```

- `{...control}` pone `id`, `aria-invalid`, `aria-describedby` y `aria-required`; no los repitas.
- Funciona igual con `<select>` y `<textarea>`.
- `validate` de RHF acepta justo lo que devuelven los validadores (`true` o un texto).
- Opcional: `validarTelefono(v, { obligatorio: false })`.

## 3. Qué validador usar

| Campo | Validador | Nota |
|---|---|---|
| Nombre de persona | `validarNombrePersona(v, 'El nombre')` | 2 a 150 caracteres |
| Correo | `validarCorreo` (y `normalizarCorreo` antes de enviar) | obligatorio, máx. 150 |
| Teléfono | `validarTelefono` y `normalizarTelefono` al enviar | se valida lo escrito y luego se normaliza |
| Contraseña nueva | `validarPasswordNueva` + `validarConfirmacionPassword` | mín. 8 caracteres Unicode, máx. 72 **bytes** |
| Contraseña de login | `validarPasswordLogin` | solo "no vacía": el formato lo decide el servidor |
| Dirección | `validarDireccion` | 5 a 255 |
| Comentario | `validarComentario` | 2.000 es regla solo del frontend |
| Referencia de pago | `validarReferenciaPago` | 4 a 255 |
| Cantidad / monto | `validarCantidad(v, stock)` / `validarMonto` | |
| Imagen / comprobante | `validarImagenDiseno` / `validarComprobante` | tipo, extensión y 5 MB |
| Cédula / RUC | `validarCedulaEcuador` / `validarRucEcuador` | **solo frontend**: el backend no guarda el dato todavía; es una heurística, no para bloquear sin permitir corregir |

## 4. Errores de la API

```tsx
import { aplicarErroresServidor, mensajeDeError } from '../../utils/validaciones'

try {
  await actualizarPerfil(datos)
} catch (falla) {
  // 422: cada mensaje va a su campo. Lo que no tenga campo vuelve como lista.
  const sueltos = aplicarErroresServidor(methods.setError, falla, {
    telefono: 'telefono',
    correo: 'email',          // varios nombres del backend → un mismo campo
    email: 'email',
    'items.*.cantidad': (i) => `cantidad_${i[0]}`,   // rutas anidadas con comodín
  })
  setAviso(sueltos.length ? sueltos.join(' ') : mensajeDeError(falla))
}
```

- `mensajeDeError(error, porDefecto)` devuelve un texto **seguro**: en 5xx nunca el del servidor; en 422 uno genérico; el código de negocio (`codigo_error`) tiene su texto propio.
- Los mensajes de un mismo campo se juntan en uno (no se pisan).
- Muestra el resumen con `<AlertaError titulo="…" mensaje={aviso} />`.

## 5. Login, registro y sesión expirada

`services/api.ts` distingue ya dos casos de 401:
- En `/auth/login`, `/auth/registro` y `/auth/oauth` es **credenciales incorrectas**: no cierra la sesión y el texto es el del flujo.
- En cualquier otra ruta es **sesión expirada**: limpia el token y lanza el evento `nexo:sesion-expirada`.

No hace falta tratarlo en cada pantalla: usa `mensajeDeError(falla)`.

## 6. Cambio de contraseña del perfil

El backend exige `password_nueva_confirmation` (regla `confirmed`). El servicio debe enviarla junto con `password_nueva`.

## 7. Filtros de entrada (que no se pueda teclear lo imposible)

Validar al enviar no basta si el campo deja escribir `32432` como nombre o `dafsfasdf` como teléfono. `utils/validaciones/filtros.ts` limpia lo que se escribe o se pega:

| Filtro | Deja pasar | Límite |
|---|---|---|
| `filtrarNombre` | letras (con tildes y ñ), espacio, `'`, `.` y `-`; no empieza con espacio ni símbolo | 150 |
| `filtrarTelefono` | dígitos, espacio, `( )` y `-`, con un `+` solo al inicio | 20 |
| `filtrarCorreo` | minúsculas, letras, números y `. _ % + - @`, con una sola `@` | 150 |

```tsx
<input
  {...register('nombre', { validate: (v) => validarNombrePersona(v) })}
  onChange={(e) => {
    e.target.value = filtrarNombre(e.target.value)
    register('nombre').onChange(e)
  }}
/>
```

Los filtros **no reemplazan** a los validadores: al enviar, el validador sigue decidiendo (por ejemplo, un nombre de una sola letra pasa el filtro y no el validador). El filtro del correo es más estricto que el validador a propósito (bloquea símbolos que ningún correo real usa), pero **solo en el registro**: en el inicio de sesión se usa `filtrarCorreoAcceso`, que solo quita espacios y pasa a minúsculas, para no impedir que una cuenta existente con un correo válido inicie sesión.

## 8. Lista de comprobación para adoptar una pantalla

- [ ] Cada campo usa `CampoFormulario` y un validador (no reglas escritas a mano).
- [ ] Los textos están en español, dicen qué corregir y no solo "inválido".
- [ ] El teléfono y el correo se normalizan antes de enviar.
- [ ] Los 422 se pegan a su campo con `aplicarErroresServidor`.
- [ ] El aviso general usa `AlertaError` y `mensajeDeError`.
- [ ] Hay una prueba que envíe el formulario inválido y compruebe el mensaje y `aria-invalid` (ver `DeliveryForm.test.tsx`).
