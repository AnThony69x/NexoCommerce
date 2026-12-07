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
| Cantidad / monto | `validarCantidad(v, stock)` / `validarMonto`; `limitarCantidad(n, stock)` para selectores con − y + | `limitarCantidad` corrige el valor (mín. 1, tope del stock, 0 = agotado) |
| Fecha de entrega | `validarFechaEntrega` y `fechaMinimaEntrega()` (para el `min` del input) | 3 días de anticipación: regla **solo del frontend** |
| Imagen / comprobante | `validarImagen(archivo, 'La portada')` (mensaje con el nombre del campo), `validarImagenDiseno` (diseño del cliente) y `validarComprobante` | tipo, extensión y 5 MB |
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

## 7. Filtros de escritura (que no se pueda teclear lo imposible)

Validar al enviar no basta si el campo deja teclear `32432` como nombre o `dafsfasdf` como teléfono. `utils/validaciones/filtros.ts` bloquea **la tecla** que no corresponde. Regla de diseño: **solo se bloquea lo que se teclea; lo que se pega, se borra o se autocompleta se conserva tal cual**, y el validador decide al enviar. Así nunca se cambia en silencio la dirección o el nombre de alguien (acordado en la revisión del PR de Login y Registro).

| Filtro | Al teclear permite | Al pegar |
|---|---|---|
| `escrituraNombre` | letras (con tildes y ñ), espacio, `'`, `.` y `-`; empieza con letra | se conserva; el validador explica |
| **Correo** (login y registro) | **no se filtra**: se conserva tal cual y lo valida `validarCorreo` (errores al salir del campo y luego en vivo) | se conserva; al enviar se normaliza a minúsculas y sin espacios en los extremos. Un filtro puede quitar un carácter válido (el apóstrofo de `o'brien@…`) y registrar otra dirección |
| `escrituraTelefonoEcuador` | dígitos; el primero 9; hasta 9 | con `+593`, `593`, `0` inicial o separadores deja los 9 dígitos; si no es un móvil de Ecuador se conserva y lo rechaza el validador |

```tsx
const campo = register('nombre', { validate: (v) => validarNombrePersona(v) })
<input
  {...campo}
  onChange={(e) => {
    e.target.value = escrituraNombre(getValues('nombre') ?? '', e.target.value)
    void campo.onChange(e)
  }}
/>
```

- **No pongas `maxLength` en estos campos:** el navegador recorta lo que se pega antes de que el filtro lo vea (por ejemplo `+593991234567` quedaría en 5 dígitos). El límite lo aplica el filtro al teclear y lo explica el validador al pegar.
- **Normaliza al enviar,** no al escribir: `normalizarCorreo` (minúsculas y sin espacios en los extremos), `normalizarEspacios` para el nombre y `telefonoEcuadorParaApi` para el teléfono (`+593` más 9 dígitos, cumple el CHECK de la BD).
- **El teléfono de Registro** es solo móvil de Ecuador por decisión de producto. Los formularios que deban admitir fijos o internacionales (Perfil) usan `validarTelefono`, no estos filtros.

## 8. Lista de comprobación para adoptar una pantalla

- [ ] Cada campo usa `CampoFormulario` y un validador (no reglas escritas a mano).
- [ ] Los textos están en español, dicen qué corregir y no solo "inválido".
- [ ] El teléfono y el correo se normalizan antes de enviar.
- [ ] Los 422 se pegan a su campo con `aplicarErroresServidor`.
- [ ] El aviso general usa `AlertaError` y `mensajeDeError`.
- [ ] Hay una prueba que envíe el formulario inválido y compruebe el mensaje y `aria-invalid` (ver `DeliveryForm.test.tsx`).
