import type { Resultado } from './texto'

export const CORREO_MAX = 150

// Parte local y dominio razonables (RFC simplificado): sin espacios, sin puntos
// consecutivos, dominio con al menos un punto y TLD de 2+ letras.
const CORREO_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/

/** El backend guarda y compara el correo en minúsculas. */
export function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase()
}

export function validarCorreo(valor: string): Resultado {
  const correo = normalizarCorreo(valor ?? '')
  if (!correo) return 'El correo es obligatorio.'
  if (/\s/.test(correo)) return 'El correo no puede contener espacios.'
  if (correo.length > CORREO_MAX) return `El correo no puede superar ${CORREO_MAX} caracteres.`
  const [local = '', dominio = ''] = correo.split('@')
  if (!correo.includes('@') || !local || !dominio) return 'Ingresa un correo válido, por ejemplo nombre@dominio.com.'
  if (local.length > 64) return 'La parte anterior a la @ del correo es demasiado larga.'
  if (local.startsWith('.') || local.endsWith('.') || correo.includes('..')) {
    return 'El correo no puede tener puntos al inicio, al final o seguidos.'
  }
  if (!CORREO_PATTERN.test(correo)) return 'Ingresa un correo válido, por ejemplo nombre@dominio.com.'
  return true
}

/** Quita los separadores permitidos (espacio, paréntesis y guion): "(099) 123-4567" → "0991234567". */
export function normalizarTelefono(valor: string): string {
  return valor.replace(/[ ()-]/g, '')
}

/**
 * Teléfono: 7 a 15 dígitos con `+` inicial opcional. Es la misma regla del CHECK de
 * la BD (`^\+?[0-9]{7,15}$`), así que lo que pasa aquí no rebota en el servidor.
 */
export function validarTelefono(valor: string, opciones: { obligatorio?: boolean } = {}): Resultado {
  const { obligatorio = true } = opciones
  const original = valor ?? ''
  if (/^ *$/.test(original)) return obligatorio ? 'El teléfono es obligatorio.' : true
  // Se valida lo que escribió la persona, con separadores explícitos; el + solo puede ser el primer carácter.
  if (!/^\+?[0-9 ()-]+$/.test(original)) {
    return 'El teléfono solo puede tener números, espacios, ( ) y guiones, y un + al inicio.'
  }
  const telefono = normalizarTelefono(original)
  if (!/^\+?\d+$/.test(telefono)) return 'Ingresa un teléfono válido, por ejemplo 0991234567 o +593991234567.'
  const digitos = telefono.replace('+', '').length
  if (digitos < 7) return 'El teléfono debe tener al menos 7 dígitos.'
  if (digitos > 15) return 'El teléfono no puede superar 15 dígitos.'
  return true
}

export const PREFIJO_TELEFONO_EC = '+593'

/**
 * Móvil de Ecuador escrito sin el prefijo ni el 0 inicial: 9 dígitos que empiezan con 9
 * (por ejemplo 991234567). Con `obligatorio: false` acepta vacío.
 */
export function validarTelefonoEcuador(valor: string, opciones: { obligatorio?: boolean } = {}): Resultado {
  const { obligatorio = true } = opciones
  if (!valor) return obligatorio ? 'El teléfono es obligatorio.' : true
  if (!/^9\d{8}$/.test(valor)) return 'Escribe 9 dígitos que empiecen con 9, sin el 0 inicial. Ejemplo: 991234567.'
  return true
}

/** Valor para enviar al backend: `+593` más los 9 dígitos (cumple `^\+?[0-9]{7,15}$` de la BD). */
export function telefonoEcuadorParaApi(valor: string): string {
  return `${PREFIJO_TELEFONO_EC}${valor}`
}
