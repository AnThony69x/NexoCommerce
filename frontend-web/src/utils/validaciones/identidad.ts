import type { Resultado } from './texto'

/**
 * Cédula y RUC de Ecuador. Hoy el backend no guarda este dato: el validador queda
 * listo para usarse cuando exista el campo. Es una heurística de los formatos históricos
 * (módulo 10 y módulo 11): el SRI advierte que algunos RUC emitidos no siguen un algoritmo
 * específico, así que no debe usarse para rechazar un RUC sin permitir corregirlo.
 */

function digitos(valor: string): number[] {
  return valor.split('').map(Number)
}

/** Provincia válida: 01 a 24 (o 30 para ecuatorianos en el exterior). */
function provinciaValida(valor: string): boolean {
  const provincia = Number(valor.slice(0, 2))
  return (provincia >= 1 && provincia <= 24) || provincia === 30
}

/** Módulo 10 de la cédula: 9 dígitos y su dígito verificador. */
function cedulaModulo10(valor: string): boolean {
  const d = digitos(valor)
  const suma = d.slice(0, 9).reduce((acc, n, i) => {
    const producto = n * (i % 2 === 0 ? 2 : 1)
    return acc + (producto > 9 ? producto - 9 : producto)
  }, 0)
  const verificador = (10 - (suma % 10)) % 10
  return verificador === d[9]
}

function modulo11(valor: string, coeficientes: number[], posicionVerificador: number): boolean {
  const d = digitos(valor)
  const suma = coeficientes.reduce((acc, c, i) => acc + c * d[i], 0)
  const residuo = suma % 11
  const verificador = residuo === 0 ? 0 : 11 - residuo
  return verificador === d[posicionVerificador]
}

export function validarCedulaEcuador(valor: string): Resultado {
  const cedula = (valor ?? '').trim()
  if (!cedula) return 'La cédula es obligatoria.'
  if (!/^\d+$/.test(cedula)) return 'La cédula solo puede tener números.'
  if (cedula.length !== 10) return 'La cédula debe tener 10 dígitos.'
  if (!provinciaValida(cedula)) return 'La cédula no es válida: el código de provincia no existe.'
  if (Number(cedula[2]) > 5) return 'La cédula no es válida: el tercer dígito debe ser menor a 6.'
  if (!cedulaModulo10(cedula)) return 'La cédula no es válida: el dígito verificador no coincide.'
  return true
}

/** RUC de persona natural (cédula + 001), sociedad privada (3.º dígito 9) o pública (3.º dígito 6). */
export function validarRucEcuador(valor: string): Resultado {
  const ruc = (valor ?? '').trim()
  if (!ruc) return 'El RUC es obligatorio.'
  if (!/^\d+$/.test(ruc)) return 'El RUC solo puede tener números.'
  if (ruc.length !== 13) return 'El RUC debe tener 13 dígitos.'
  if (!provinciaValida(ruc)) return 'El RUC no es válido: el código de provincia no existe.'
  const tercero = Number(ruc[2])
  let valido: boolean
  let sufijoOk: boolean
  if (tercero < 6) {
    valido = cedulaModulo10(ruc)
    sufijoOk = Number(ruc.slice(10)) >= 1
  } else if (tercero === 9) {
    valido = modulo11(ruc, [4, 3, 2, 7, 6, 5, 4, 3, 2], 9)
    sufijoOk = Number(ruc.slice(10)) >= 1
  } else if (tercero === 6) {
    valido = modulo11(ruc, [3, 2, 7, 6, 5, 4, 3, 2], 8)
    sufijoOk = Number(ruc.slice(9)) >= 1
  } else {
    return 'El RUC no es válido: el tercer dígito no corresponde a ningún tipo de contribuyente.'
  }
  if (!valido) return 'El RUC no es válido: el dígito verificador no coincide.'
  if (!sufijoOk) return 'El RUC no es válido: el código de establecimiento debe ser mayor a 000.'
  return true
}
