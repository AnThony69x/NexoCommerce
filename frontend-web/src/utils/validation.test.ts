import { describe, expect, it } from 'vitest'
import {
  DIAS_ANTICIPACION_ENTREGA,
  MENSAJE_FECHA_ANTICIPACION,
  clampCantidad,
  getMinimumDeliveryDate,
  hayStock,
  reglaNombreRegistro,
  reglaPasswordRegistro,
  reglaTelefonoRegistro,
  validarCorreo,
  validarFechaEntrega,
} from './validation'

describe('validación de cuentas', () => {
  it.each([
    ['usuario.ejemplo.com', 'debe contener una arroba'],
    ['usuario@@ejemplo.com', 'una sola arroba'],
    ['usuario@', 'después de la arroba'],
    ['@ejemplo.com', 'antes de la arroba'],
    [' usuario@ejemplo.com', 'no debe contener espacios'],
    ['usuário@ejemplo.com', 'letras con tilde'],
    ['niño@ejemplo.com', 'la letra ñ'],
    ['usuario😀@ejemplo.com', 'emojis'],
    ['usuario..otro@ejemplo.com', 'puntos consecutivos'],
    ['usuario@ejemplo', 'dominio completo'],
    ['usuario@-ejemplo.com', 'Revisa el dominio'],
    ['.usuario@ejemplo.com', 'empezar ni terminar con un punto'],
  ])('identifica el problema de %s', (correo, mensaje) => {
    expect(validarCorreo(correo)).toContain(mensaje)
  })

  it('acepta alias y dominios válidos y aplica el máximo de 150 caracteres', () => {
    expect(validarCorreo('Nombre.apellido+compras_1-a@correo.mi-dominio.ec')).toBe(true)
    const correo = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(18)}.ec`
    expect(correo).toHaveLength(150)
    expect(validarCorreo(correo)).toBe(true)
    expect(validarCorreo(`${correo}c`)).toContain('150 caracteres')
  })

  it('permite nombres con tildes, guiones y apóstrofos', () => {
    const { validate } = reglaNombreRegistro()
    expect(validate(" María-José Muñoz O'Connor ")).toBe(true)
    expect(validate('Ana 2')).toContain('números')
    expect(validate('Ana 😀')).toContain('solo admite letras')
    expect(validate('  ')).toContain('obligatorio')
  })

  it('comprueba la longitud y los caracteres del teléfono de registro', () => {
    const { validate } = reglaTelefonoRegistro()
    expect(validate('+593987654321')).toBe(true)
    expect(validate('098 765 4321')).toContain('sin espacios')
    expect(validate('123456')).toContain('entre 7 y 15')
    expect(validate('1'.repeat(16))).toContain('entre 7 y 15')
  })

  it('comprueba el mínimo de caracteres y el máximo de bytes de bcrypt', () => {
    const { validate } = reglaPasswordRegistro()
    expect(validate('😀'.repeat(7))).toContain('8 caracteres')
    expect(validate('abcd1234')).toBe(true)
    expect(validate('á'.repeat(36))).toBe(true)
    expect(validate('á'.repeat(37))).toContain('72 bytes')
  })
})

describe('clampCantidad', () => {
  it('devuelve 0 cuando no hay stock', () => {
    expect(clampCantidad(3, 0)).toBe(0)
    expect(clampCantidad(3, -1)).toBe(0)
  })

  it('nunca baja de 1 y siempre es un entero', () => {
    expect(clampCantidad(0)).toBe(1)
    expect(clampCantidad(-4)).toBe(1)
    expect(clampCantidad(2.9)).toBe(2)
  })

  it('respeta el stock disponible', () => {
    expect(clampCantidad(10, 4)).toBe(4)
    expect(clampCantidad(2, 4)).toBe(2)
  })

  it('normaliza valores no numericos', () => {
    expect(clampCantidad(Number.NaN)).toBe(1)
    expect(clampCantidad(Number.POSITIVE_INFINITY)).toBe(1)
  })
})

describe('validarFechaEntrega', () => {
  it('exige una fecha', () => {
    expect(validarFechaEntrega('')).toBe(
      'La fecha de entrega es obligatoria.',
    )
  })

  it('rechaza fechas imposibles', () => {
    expect(validarFechaEntrega('2026-13-45')).toBe('Ingresa una fecha válida.')
    expect(validarFechaEntrega('no-es-fecha')).toBe('Ingresa una fecha válida.')
  })

  it('exige la anticipacion minima', () => {
    const minima = getMinimumDeliveryDate()
    expect(validarFechaEntrega(minima)).toBe(true)
    expect(validarFechaEntrega('2020-01-01')).toBe(MENSAJE_FECHA_ANTICIPACION)
  })

  it('calcula la fecha minima con los dias de anticipacion', () => {
    const desde = new Date(2026, 0, 10)
    const esperada = new Date(2026, 0, 10 + DIAS_ANTICIPACION_ENTREGA)
    const iso = `${esperada.getFullYear()}-${`${esperada.getMonth() + 1}`.padStart(2, '0')}-${`${esperada.getDate()}`.padStart(2, '0')}`
    expect(getMinimumDeliveryDate(desde)).toBe(iso)
  })
})

describe('hayStock', () => {
  it('trata undefined como agotado', () => {
    expect(hayStock(undefined)).toBe(false)
    expect(hayStock(0)).toBe(false)
    expect(hayStock(1)).toBe(true)
  })
})
