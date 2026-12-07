import { describe, expect, it } from 'vitest'
import { validarCedulaEcuador, validarRucEcuador } from './identidad'

describe('validarCedulaEcuador', () => {
  it.each(['1710034065', '0926687856', '1713175071'])('acepta la cédula válida %s', (c) => {
    expect(validarCedulaEcuador(c)).toBe(true)
  })

  it.each([
    ['', 'obligatoria'],
    ['171003406', '10 dígitos'],
    ['17100340650', '10 dígitos'],
    ['17100A4065', 'solo puede tener números'],
    ['1710034066', 'dígito verificador'],
    ['9910034065', 'provincia'],
    ['0010034065', 'provincia'],
    ['1760034065', 'tercer dígito'],
  ])('rechaza "%s"', (cedula, parte) => {
    expect(validarCedulaEcuador(cedula) as string).toContain(parte)
  })

  it('acepta la provincia 30 (ecuatorianos en el exterior) si el dígito verificador cuadra', () => {
    // 30 + 1 + 6 dígitos + verificador calculado con el mismo módulo 10.
    const base = '301000000'
    const suma = base.split('').reduce((acc, n, i) => {
      const p = Number(n) * (i % 2 === 0 ? 2 : 1)
      return acc + (p > 9 ? p - 9 : p)
    }, 0)
    const verificador = (10 - (suma % 10)) % 10
    expect(validarCedulaEcuador(`${base}${verificador}`)).toBe(true)
  })
})

describe('validarRucEcuador', () => {
  it('acepta un RUC de persona natural (cédula + 001)', () => {
    expect(validarRucEcuador('1710034065001')).toBe(true)
  })

  it('acepta un RUC de sociedad privada y uno de sector público', () => {
    expect(validarRucEcuador('1790016919001')).toBe(true)
    expect(validarRucEcuador('1760001040001')).toBe(true)
  })

  it.each([
    ['', 'obligatorio'],
    ['171003406500', '13 dígitos'],
    ['17100340650A1', 'solo puede tener números'],
    ['1710034066001', 'dígito verificador'],
    ['1710034065000', 'establecimiento'],
    ['1770034065001', 'tercer dígito'],
    ['9910034065001', 'provincia'],
  ])('rechaza "%s"', (ruc, parte) => {
    expect(validarRucEcuador(ruc) as string).toContain(parte)
  })
})
