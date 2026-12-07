import { CORREO_MAX } from './contacto'
import { NOMBRE_MAX } from './texto'

/**
 * Filtros de entrada: limpian lo que se escribe o se pega para que no entre lo imposible.
 * No reemplazan a los validadores (que siguen decidiendo al enviar); solo evitan que se tecleen
 * caracteres que ningún valor válido puede tener. Se usan en el `onChange` del campo:
 *
 *   onChange={(e) => setValue('nombre', filtrarNombre(e.target.value))}
 */

/** Nombre: letras de cualquier idioma, marcas (tildes), espacio, apóstrofo, punto y guion; máx. 150. */
export function filtrarNombre(valor: string): string {
  return valor
    .replace(/[^\p{L}\p{M}'’.\- ]/gu, '')
    .replace(/^[^\p{L}]+/u, '')
    .replace(/ {2,}/g, ' ')
    .slice(0, NOMBRE_MAX)
}

/** Teléfono: dígitos, espacio, paréntesis y guion, con un `+` solo al inicio; máx. 20 (límite de la BD en pedidos). */
export function filtrarTelefono(valor: string): string {
  const conMas = valor.trimStart().startsWith('+')
  const resto = valor.replace(/[^\d ()-]/g, '')
  return ((conMas ? '+' : '') + resto).slice(0, 20)
}

/** Correo: minúsculas, sin espacios, solo letras, números y `. _ % + - @`, con una sola `@` y sin puntos seguidos ni al inicio; máx. 150. */
export function filtrarCorreo(valor: string): string {
  const limpio = valor.toLowerCase().replace(/[^a-z0-9._%+\-@]/g, '').replace(/\.{2,}/g, '.').replace(/^\./, '')
  const arroba = limpio.indexOf('@')
  const unaSola = arroba === -1 ? limpio : limpio.slice(0, arroba + 1) + limpio.slice(arroba + 1).replace(/@/g, '')
  return unaSola.slice(0, CORREO_MAX)
}

/**
 * Teléfono móvil de Ecuador sin el prefijo: solo los 9 dígitos que siguen al `+593`, y empiezan con 9
 * (el 0 inicial de "099…" no va). Pegar "0991234567", "593991234567" o "+593 99 123 4567" deja "991234567".
 */
export function filtrarTelefonoEcuador(valor: string): string {
  let digitos = valor.replace(/\D/g, '')
  if (digitos.startsWith('593') && (valor.trimStart().startsWith('+') || digitos.length > 9)) digitos = digitos.slice(3)
  digitos = digitos.replace(/^0+/, '')
  if (digitos && digitos[0] !== '9') return ''
  return digitos.slice(0, 9)
}

/**
 * Correo en el inicio de sesión: solo minúsculas, sin espacios y con el tope de longitud. No quita símbolos:
 * una cuenta existente puede tener cualquier carácter que permita `validarCorreo`, y el login no debe impedírselo.
 */
export function filtrarCorreoAcceso(valor: string): string {
  return valor.replace(/\s/g, '').toLowerCase().slice(0, CORREO_MAX)
}
