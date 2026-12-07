/**
 * Validadores de texto libre. Todos devuelven `true` si el valor es válido o el
 * mensaje de error (formato de `validate` de React Hook Form).
 * Los límites coinciden con las reglas del backend (FormRequest) y la BD.
 */

export type Resultado = true | string

// Caracteres de control (salvo tab y salto de línea): nunca son texto legítimo.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const CONTROL_GLOBAL = new RegExp(CONTROL.source, 'g')

/** Quita espacios al inicio/fin y colapsa los repetidos. */
export function normalizarEspacios(valor: string): string {
  return valor.replace(/\s+/g, ' ').trim()
}

/** Quita caracteres de control (p. ej. pegados desde otras apps). */
export function limpiarControl(valor: string): string {
  return valor.replace(CONTROL_GLOBAL, '')
}

export const NOMBRE_MIN = 2
export const NOMBRE_MAX = 150
export const DIRECCION_MIN = 5
export const DIRECCION_MAX = 255
export const COMENTARIO_MAX = 2000
export const BUSQUEDA_MAX = 100
export const REFERENCIA_MIN = 4
export const REFERENCIA_MAX = 255

// Letras de cualquier idioma (tildes, ñ), marcas, espacio, apóstrofo, punto y guion.
const NOMBRE_PATTERN = /^\p{L}[\p{L}\p{M}'’.\- ]*$/u

/** Nombre de persona: solo letras y separadores comunes, sin números ni símbolos. */
export function validarNombrePersona(valor: string, campo = 'El nombre'): Resultado {
  const texto = normalizarEspacios(valor ?? '')
  if (!texto) return `${campo} es obligatorio.`
  if (texto.length < NOMBRE_MIN) return `${campo} debe tener al menos ${NOMBRE_MIN} caracteres.`
  if (texto.length > NOMBRE_MAX) return `${campo} no puede superar ${NOMBRE_MAX} caracteres.`
  if (/\d/.test(texto)) return `${campo} no puede contener números.`
  if (!NOMBRE_PATTERN.test(texto)) return `${campo} solo puede tener letras, espacios, punto, guion y apóstrofo.`
  if (texto.replace(/[^\p{L}]/gu, '').length < NOMBRE_MIN) return `${campo} debe tener al menos ${NOMBRE_MIN} letras.`
  return true
}

/** Dirección de entrega: 5 a 255 caracteres, con al menos una letra y sin caracteres de control. */
export function validarDireccion(valor: string): Resultado {
  const texto = normalizarEspacios(valor ?? '')
  if (!texto) return 'La dirección es obligatoria.'
  if (CONTROL.test(valor)) return 'La dirección contiene caracteres no permitidos.'
  if (texto.length < DIRECCION_MIN) return `La dirección debe tener al menos ${DIRECCION_MIN} caracteres.`
  if (texto.length > DIRECCION_MAX) return `La dirección no puede superar ${DIRECCION_MAX} caracteres.`
  if (!/\p{L}/u.test(texto)) return 'La dirección debe incluir al menos una letra (calle, barrio o referencia).'
  return true
}

/** Comentario opcional (indicaciones del producto). */
export function validarComentario(valor: string): Resultado {
  if (!valor) return true
  if (CONTROL.test(valor)) return 'Las indicaciones contienen caracteres no permitidos.'
  if (valor.length > COMENTARIO_MAX) return `Las indicaciones no pueden superar ${COMENTARIO_MAX} caracteres.`
  return true
}

/** Texto de búsqueda sano: sin control, espacios normalizados y con tope de longitud. */
export function sanearBusqueda(valor: string): string {
  return normalizarEspacios(limpiarControl(valor)).slice(0, BUSQUEDA_MAX)
}

/** Referencia de pago/transferencia: 4 a 255, letras, números y separadores comunes. */
export function validarReferenciaPago(valor: string): Resultado {
  const texto = normalizarEspacios(valor ?? '')
  if (!texto) return 'La referencia de pago es obligatoria.'
  if (texto.length < REFERENCIA_MIN) return `La referencia debe tener al menos ${REFERENCIA_MIN} caracteres.`
  if (texto.length > REFERENCIA_MAX) return `La referencia no puede superar ${REFERENCIA_MAX} caracteres.`
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._\-/#:]*$/u.test(texto)) {
    return 'La referencia solo puede tener letras, números, espacios y . _ - / # :'
  }
  return true
}
