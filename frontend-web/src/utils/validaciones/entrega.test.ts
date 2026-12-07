import { afterEach, describe, expect, it, vi } from 'vitest'
import { DIAS_ANTICIPACION_ENTREGA, MENSAJE_FECHA_ANTICIPACION, fechaMinimaEntrega, validarFechaEntrega } from './entrega'
import { limitarCantidad } from './numeros'

afterEach(() => {
  vi.useRealTimers()
})

describe('fechaMinimaEntrega', () => {
  it('es hoy más los días de anticipación, con la hora local', () => {
    expect(DIAS_ANTICIPACION_ENTREGA).toBe(3)
    expect(fechaMinimaEntrega(new Date(2026, 11, 6))).toBe('2026-12-09')
  })
  it('cruza el fin de mes y de año', () => {
    expect(fechaMinimaEntrega(new Date(2026, 0, 30))).toBe('2026-02-02')
    expect(fechaMinimaEntrega(new Date(2026, 11, 30))).toBe('2027-01-02')
  })
})

describe('validarFechaEntrega', () => {
  it('rechaza vacío, formato roto y fechas que no existen', () => {
    expect(validarFechaEntrega('')).toBe('La fecha de entrega es obligatoria.')
    expect(validarFechaEntrega('mañana')).toBe('Ingresa una fecha válida.')
    expect(validarFechaEntrega('2026-02-31')).toBe('Ingresa una fecha válida.')
  })
  it('exige la anticipación mínima y acepta el día límite', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 6, 22, 0, 0))
    expect(validarFechaEntrega('2026-12-08')).toBe(MENSAJE_FECHA_ANTICIPACION)
    expect(validarFechaEntrega('2026-12-09')).toBe(true)
    expect(validarFechaEntrega('2027-01-15')).toBe(true)
  })
})

describe('limitarCantidad', () => {
  it('mínimo 1 y entero', () => {
    expect(limitarCantidad(0)).toBe(1)
    expect(limitarCantidad(-4)).toBe(1)
    expect(limitarCantidad(2.9)).toBe(2)
    expect(limitarCantidad(Number.NaN)).toBe(1)
  })
  it('respeta el stock y 0 significa agotado', () => {
    expect(limitarCantidad(10, 3)).toBe(3)
    expect(limitarCantidad(2, 3)).toBe(2)
    expect(limitarCantidad(2, 0)).toBe(0)
  })
  it('sin stock (null o indefinido) no pone tope', () => {
    expect(limitarCantidad(50, null)).toBe(50)
    expect(limitarCantidad(50, undefined)).toBe(50)
  })
})
