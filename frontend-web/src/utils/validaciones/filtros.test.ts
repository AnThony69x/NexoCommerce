import { describe, expect, it } from 'vitest'
import {
  escrituraNombre,
  escrituraTelefonoEcuador,
  filtrarEscritura,
  limpiarTelefonoEcuadorPegado,
} from './filtros'
import { telefonoEcuadorParaApi, validarCorreo, validarTelefono, validarTelefonoEcuador } from './index'

describe('validarCorreo con lo que el filtro ya no toca', () => {
  it.each(["o'brien+x@correo.com", 'ana_perez-1%x@correo.com'])('acepta %s', (correo) => {
    expect(validarCorreo(correo)).toBe(true)
  })
  it.each(['ana @correo.com', 'josé@correo.com', 'ana;@correo.com', 'ana@@correo.com'])('rechaza %s', (correo) => {
    expect(typeof validarCorreo(correo)).toBe('string')
  })
})

/** Simula teclear un carácter al final. */
const teclear = (fn: (a: string, n: string) => string, antes: string, c: string) => fn(antes, antes + c)

describe('filtrarEscritura', () => {
  it('solo bloquea un carácter nuevo; pegar, borrar y autocompletar se conservan', () => {
    const soloLetras = (c: string) => /[a-z]/.test(c)
    expect(filtrarEscritura('ab', 'ab1', soloLetras)).toBe('ab')
    expect(filtrarEscritura('ab', 'abc', soloLetras)).toBe('abc')
    expect(filtrarEscritura('ab', 'ab123', soloLetras)).toBe('ab123')
    expect(filtrarEscritura('abc', 'ab', soloLetras)).toBe('ab')
  })
  it('detecta el carácter insertado en medio del texto', () => {
    expect(filtrarEscritura('ac', 'a1c', (c) => /[a-z]/.test(c))).toBe('ac')
    expect(filtrarEscritura('ac', 'abc', (c) => /[a-z]/.test(c))).toBe('abc')
  })
})

describe('escrituraNombre', () => {
  it('bloquea números y símbolos al teclear', () => {
    expect(teclear(escrituraNombre, '', '3')).toBe('')
    expect(teclear(escrituraNombre, 'Ana', '3')).toBe('Ana')
    expect(teclear(escrituraNombre, 'Ana', '@')).toBe('Ana')
  })
  it('deja tildes, ñ, apóstrofo, punto y guion; no empieza con espacio ni símbolo', () => {
    expect(teclear(escrituraNombre, 'Jos', 'é')).toBe('José')
    expect(teclear(escrituraNombre, 'Nú', 'ñ')).toBe('Núñ')
    expect(teclear(escrituraNombre, 'O', "'")).toBe("O'")
    expect(teclear(escrituraNombre, '', ' ')).toBe('')
    expect(teclear(escrituraNombre, 'Ana ', ' ')).toBe('Ana ')
  })
  it('un nombre pegado con números se conserva y lo rechaza el validador', async () => {
    const { validarNombrePersona } = await import('./index')
    const pegado = escrituraNombre('', 'Ana 2')
    expect(pegado).toBe('Ana 2')
    expect(typeof validarNombrePersona(pegado)).toBe('string')
  })
})

describe('escrituraTelefonoEcuador', () => {
  it('al teclear: solo dígitos, el primero 9, hasta 9', () => {
    expect(teclear(escrituraTelefonoEcuador, '', 'd')).toBe('')
    expect(teclear(escrituraTelefonoEcuador, '', '0')).toBe('')
    expect(teclear(escrituraTelefonoEcuador, '', '5')).toBe('')
    expect(teclear(escrituraTelefonoEcuador, '', '9')).toBe('9')
    expect(teclear(escrituraTelefonoEcuador, '99', 'x')).toBe('99')
    expect(teclear(escrituraTelefonoEcuador, '99123', '4')).toBe('991234')
    expect(teclear(escrituraTelefonoEcuador, '991234567', '8')).toBe('991234567')
  })
  it('al pegar con prefijo, con 0 o con separadores deja los 9 dígitos', () => {
    expect(escrituraTelefonoEcuador('', '+593991234567')).toBe('991234567')
    expect(escrituraTelefonoEcuador('', '+593 99 123 4567')).toBe('991234567')
    expect(escrituraTelefonoEcuador('', '593991234567')).toBe('991234567')
    expect(escrituraTelefonoEcuador('', '0991234567')).toBe('991234567')
    expect(escrituraTelefonoEcuador('', '(099) 123-4567')).toBe('991234567')
  })
  it('un número pegado que no es móvil se conserva y lo rechaza el validador (no se borra)', () => {
    expect(escrituraTelefonoEcuador('', '042345678')).toBe('042345678')
    expect(typeof validarTelefonoEcuador('042345678')).toBe('string')
    expect(escrituraTelefonoEcuador('', '+14155550123')).toBe('+14155550123')
  })
  it('el valor para la API cumple el CHECK de la BD', () => {
    const api = telefonoEcuadorParaApi('991234567')
    expect(api).toBe('+593991234567')
    expect(/^\+?[0-9]{7,15}$/.test(api)).toBe(true)
    expect(validarTelefono(api)).toBe(true)
  })
})

describe('limpiarTelefonoEcuadorPegado', () => {
  it('no toca lo que no tiene forma de móvil de Ecuador', () => {
    expect(limpiarTelefonoEcuadorPegado('abc')).toBe('abc')
    expect(limpiarTelefonoEcuadorPegado('12345')).toBe('12345')
  })
})
