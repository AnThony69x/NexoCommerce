import { CORREO_MAX } from './contacto'
import { NOMBRE_MAX } from './texto'

/**
 * Filtros de escritura: bloquean la tecla que no corresponde mientras la persona escribe.
 * Reglas de diseño (acordadas en la revisión del PR de Login y Registro):
 *  - Solo se bloquea lo que se TECLEA (un carácter nuevo). Lo que se PEGA, se borra o se autocompleta
 *    se conserva tal cual: nunca se cambia en silencio la dirección o el nombre de alguien.
 *  - El validador decide al enviar y explica qué corregir. Estos filtros no lo sustituyen.
 *
 * Uso en el `onChange` de React Hook Form:
 *
 *   onChange={(e) => {
 *     e.target.value = escrituraNombre(getValues('nombre') ?? '', e.target.value)
 *     void campo.onChange(e)
 *   }}
 */

/**
 * Si el cambio es un único carácter nuevo y `permitida` no lo acepta, devuelve el valor anterior (se
 * ignora la tecla). En cualquier otro cambio (pegar, borrar, autocompletar) devuelve el valor nuevo.
 */
export function filtrarEscritura(
  anterior: string,
  nuevo: string,
  permitida: (caracter: string, anterior: string) => boolean,
): string {
  if (nuevo.length !== anterior.length + 1) return nuevo
  let i = 0
  while (i < anterior.length && anterior[i] === nuevo[i]) i++
  return permitida(nuevo[i], anterior) ? nuevo : anterior
}

/** Nombre: letras de cualquier idioma, marcas (tildes), espacio, apóstrofo, punto y guion. Empieza con letra. */
export function escrituraNombre(anterior: string, nuevo: string): string {
  return filtrarEscritura(anterior, nuevo, (c, antes) => {
    if (antes.length >= NOMBRE_MAX) return false
    if (!/[\p{L}\p{M}'’.\- ]/u.test(c)) return false
    if (antes === '') return /\p{L}/u.test(c)
    return !(c === ' ' && antes.endsWith(' '))
  })
}

/** Correo al registrarse: al teclear solo letras, números y `. _ % + - @` (una sola `@`). */
export function escrituraCorreo(anterior: string, nuevo: string): string {
  return filtrarEscritura(anterior, nuevo, (c, antes) => {
    if (antes.length >= CORREO_MAX) return false
    if (c === '@') return !antes.includes('@') && antes !== ''
    return /[A-Za-z0-9._%+-]/.test(c)
  })
}

/** Correo al iniciar sesión: solo se ignora el espacio al teclear; no se bloquea ningún símbolo válido. */
export function escrituraCorreoAcceso(anterior: string, nuevo: string): string {
  return filtrarEscritura(anterior, nuevo, (c, antes) => antes.length < CORREO_MAX && /\S/.test(c))
}

/**
 * Pegado de un teléfono de Ecuador: quita separadores y el prefijo (`+593` o `593`) o el 0 inicial para dejar
 * los 9 dígitos. Si no tiene esa forma, se devuelve sin tocar y lo rechaza el validador.
 */
export function limpiarTelefonoEcuadorPegado(valor: string): string {
  let t = valor.replace(/[\s().-]/g, '')
  if (t.startsWith('+593')) t = t.slice(4)
  else if (/^593\d{9}$/.test(t)) t = t.slice(3)
  if (/^0\d{9}$/.test(t)) t = t.slice(1)
  return t
}

/**
 * Teléfono móvil de Ecuador sin el prefijo `+593`: al teclear solo dígitos, el primero 9 y hasta 9 en total
 * (el 0 inicial no va). Al pegar se acepta con o sin prefijo o 0 y se deja en 9 dígitos si tiene esa forma.
 */
export function escrituraTelefonoEcuador(anterior: string, nuevo: string): string {
  if (nuevo.length === anterior.length + 1) {
    return filtrarEscritura(anterior, nuevo, (c, antes) => /\d/.test(c) && antes.length < 9 && (antes !== '' || c === '9'))
  }
  return limpiarTelefonoEcuadorPegado(nuevo)
}
