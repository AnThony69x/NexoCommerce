import { describe, expect, it } from 'vitest'
import {
  normalizarEspacios,
  sanearBusqueda,
  validarComentario,
  validarDireccion,
  validarNombrePersona,
  validarReferenciaPago,
} from './texto'

describe('validarNombrePersona', () => {
  it.each(['María José', "O'Brien", 'Ana-Lucía', 'José Núñez', 'Li', 'Jean-Luc Picard Jr.'])('acepta %s', (nombre) => {
    expect(validarNombrePersona(nombre)).toBe(true)
  })

  it.each([
    ['', 'obligatorio'],
    ['   ', 'obligatorio'],
    ['A', 'al menos 2'],
    ['Juan3', 'números'],
    ['###', 'solo puede tener letras'],
    ['-.-', 'solo puede tener letras'],
    ['Ana_Lucía', 'solo puede tener letras'],
    ['a'.repeat(151), 'superar 150'],
  ])('rechaza "%s"', (nombre, parte) => {
    const resultado = validarNombrePersona(nombre)
    expect(typeof resultado).toBe('string')
    expect(resultado as string).toContain(parte)
  })

  it('usa el nombre del campo en el mensaje', () => {
    expect(validarNombrePersona('', 'El apellido')).toBe('El apellido es obligatorio.')
  })
})

describe('validarDireccion', () => {
  it('acepta una dirección normal', () => {
    expect(validarDireccion('Av. Amazonas N24-03 y Colón, Quito')).toBe(true)
  })

  it.each([
    ['', 'obligatoria'],
    ['Av', 'al menos 5'],
    ['12345 6789', 'al menos una letra'],
    ['x'.repeat(256), 'superar 255'],
    ['Calle 5\u0007 y 6', 'no permitidos'],
  ])('rechaza "%s"', (direccion, parte) => {
    expect(validarDireccion(direccion) as string).toContain(parte)
  })
})

describe('validarComentario', () => {
  it('permite vacío, saltos de línea y 2000 caracteres', () => {
    expect(validarComentario('')).toBe(true)
    expect(validarComentario('Línea 1\nLínea 2')).toBe(true)
    expect(validarComentario('a'.repeat(2000))).toBe(true)
  })

  it('rechaza más de 2000 caracteres y caracteres de control', () => {
    expect(validarComentario('a'.repeat(2001)) as string).toContain('2000')
    expect(validarComentario('hola\u0000') as string).toContain('no permitidos')
  })
})

describe('sanearBusqueda', () => {
  it('limpia espacios, control y limita a 100', () => {
    expect(sanearBusqueda('  torta   de \u0007 chocolate  ')).toBe('torta de chocolate')
    expect(sanearBusqueda('a'.repeat(300))).toHaveLength(100)
  })
})

describe('validarReferenciaPago', () => {
  it.each(['ABC-12345', 'TRX 2026/12/06 #88', 'REF:00123', '7', 'a'])('acepta %s', (ref) => {
    expect(validarReferenciaPago(ref)).toBe(true)
  })

  it.each([
    ['', 'obligatoria'],
    ['   ', 'obligatoria'],
    ['<script>', 'solo puede tener'],
    ['x'.repeat(256), 'superar 255'],
  ])('rechaza "%s"', (ref, parte) => {
    expect(validarReferenciaPago(ref) as string).toContain(parte)
  })
})

describe('normalizarEspacios', () => {
  it('colapsa espacios y saltos', () => {
    expect(normalizarEspacios('  a \n  b\t c ')).toBe('a b c')
  })
})
