import type { Resultado } from './texto'

export const CANTIDAD_MAX = 99

/** Cantidad entera de 1 a `maximo` (por defecto 99; si hay stock, el menor de los dos). */
export function validarCantidad(valor: unknown, stock?: number | null): Resultado {
  const texto = String(valor ?? '').trim()
  if (!texto) return 'Ingresa una cantidad.'
  if (!/^\d+$/.test(texto)) return 'La cantidad debe ser un número entero, sin decimales ni signos.'
  const cantidad = Number(texto)
  if (cantidad < 1) return 'La cantidad mínima es 1.'
  if (stock !== undefined && stock !== null) {
    if (stock <= 0) return 'Este producto está agotado.'
    if (cantidad > stock) return `Solo quedan ${stock} unidades disponibles.`
  }
  if (cantidad > CANTIDAD_MAX) return `La cantidad máxima por pedido es ${CANTIDAD_MAX}.`
  return true
}

/**
 * Cantidad segura para un selector con botones − y +: entera, mínimo 1 y, si hay stock, nunca más que el stock
 * (0 = agotado). A diferencia de `validarCantidad`, no explica el error: corrige el valor.
 */
export function limitarCantidad(cantidad: number, stock?: number | null): number {
  const segura = Number.isFinite(cantidad) ? Math.floor(cantidad) : 1
  if (stock !== undefined && stock !== null && stock <= 0) return 0
  const conMinimo = Math.max(1, segura)
  return stock === undefined || stock === null ? conMinimo : Math.min(conMinimo, stock)
}

/** Monto con dos decimales, como lo exige el backend: `^(0|[1-9]\d{0,7})\.\d{2}$`. */
export function validarMonto(valor: string): Resultado {
  const texto = (valor ?? '').trim()
  if (!texto) return 'El monto es obligatorio.'
  if (!/^(?:0|[1-9]\d{0,7})\.\d{2}$/.test(texto)) return 'El monto debe tener dos decimales, por ejemplo 24.00.'
  if (Number(texto) <= 0) return 'El monto debe ser mayor a cero.'
  return true
}

/** Formatea un número a la forma que acepta el backend ("24.00"). */
export function aMontoApi(valor: number): string {
  return valor.toFixed(2)
}
