import { describe, expect, it } from 'vitest'
import { aMontoApi, validarCantidad, validarMonto } from './numeros'

describe('validarCantidad', () => {
  it('acepta enteros de 1 al máximo', () => {
    expect(validarCantidad(1)).toBe(true)
    expect(validarCantidad('99')).toBe(true)
  })

  it.each([
    ['', 'cantidad'],
    ['abc', 'entero'],
    ['1.5', 'entero'],
    ['-2', 'entero'],
    ['0', 'mínima'],
    ['100', 'máxima'],
  ])('rechaza "%s"', (valor, parte) => {
    expect(validarCantidad(valor) as string).toContain(parte)
  })

  it('respeta el stock', () => {
    expect(validarCantidad(3, 5)).toBe(true)
    expect(validarCantidad(6, 5) as string).toContain('Solo quedan 5')
    expect(validarCantidad(1, 0) as string).toContain('agotado')
    expect(validarCantidad(50, null)).toBe(true)
  })
})

describe('validarMonto', () => {
  it.each(['0.50', '24.00', '12345678.99'])('acepta %s', (m) => {
    expect(validarMonto(m)).toBe(true)
  })

  it.each([
    ['', 'obligatorio'],
    ['24', 'dos decimales'],
    ['24.5', 'dos decimales'],
    ['024.00', 'dos decimales'],
    ['-1.00', 'dos decimales'],
    ['0.00', 'mayor a cero'],
    ['123456789.00', 'dos decimales'],
  ])('rechaza "%s"', (monto, parte) => {
    expect(validarMonto(monto) as string).toContain(parte)
  })

  it('formatea a dos decimales', () => {
    expect(aMontoApi(24)).toBe('24.00')
    expect(aMontoApi(0.5)).toBe('0.50')
  })
})
