import { describe, expect, it } from 'vitest'
import { normalizarCorreo, normalizarTelefono, validarCorreo, validarTelefono } from './contacto'

describe('validarCorreo', () => {
  it.each(['ana@correo.com', 'ANA.Lopez+tienda@mail.example.org', 'a_b-c@sub.dominio.ec'])('acepta %s', (c) => {
    expect(validarCorreo(c)).toBe(true)
  })

  it.each([
    ['', 'obligatorio'],
    ['ana', 'válido'],
    ['ana@', 'válido'],
    ['@correo.com', 'válido'],
    ['ana@correo', 'válido'],
    ['ana @correo.com', 'espacios'],
    ['.ana@correo.com', 'puntos'],
    ['ana..lopez@correo.com', 'puntos'],
    ['ana@correo..com', 'puntos'],
    ['ana@-correo.com', 'válido'],
    [`${'a'.repeat(140)}@correo.com`, 'superar 150'],
  ])('rechaza "%s"', (correo, parte) => {
    expect(validarCorreo(correo) as string).toContain(parte)
  })

  it('normaliza a minúsculas sin espacios', () => {
    expect(normalizarCorreo('  Ana@Correo.COM ')).toBe('ana@correo.com')
  })
})

describe('validarTelefono', () => {
  it.each(['0991234567', '+593991234567', '(099) 123-4567', '099 123 4567', '022345678', '+1 (415) 555-2671'])(
    'acepta %s',
    (t) => {
      expect(validarTelefono(t)).toBe(true)
    },
  )

  it.each([
    ['', 'obligatorio'],
    ['abc1234567', 'solo puede tener números'],
    ['099-123-4567 ext 5', 'solo puede tener números'],
    ['12345', 'al menos 7'],
    ['1234567890123456', 'superar 15'],
    ['0991+234567', 'un + al inicio'],
    ['(+593) 991234567', 'un + al inicio'],
    ['099.123.4567', 'solo puede tener números'],
    ['099\t1234567', 'solo puede tener números'],
    ['\t0991234567', 'solo puede tener números'],
    ['0991234567\n', 'solo puede tener números'],
    ['--------', 'válido'],
  ])('rechaza "%s"', (telefono, parte) => {
    expect(validarTelefono(telefono) as string).toContain(parte)
  })

  it('puede ser opcional', () => {
    expect(validarTelefono('', { obligatorio: false })).toBe(true)
    expect(validarTelefono('12', { obligatorio: false })).not.toBe(true)
  })

  it('valida lo escrito y después normaliza', () => {
    expect(normalizarTelefono('(099) 123-4567')).toBe('0991234567')
    expect(normalizarTelefono(' +593 99 123 4567 ')).toBe('+593991234567')
    // Lo normalizado cumple el CHECK de la BD de usuarios.
    expect(normalizarTelefono('(099) 123-4567')).toMatch(/^\+?[0-9]{7,15}$/)
  })
})
