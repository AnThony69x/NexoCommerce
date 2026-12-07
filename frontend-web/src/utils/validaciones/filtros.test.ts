import { describe, expect, it } from 'vitest'
import { filtrarCorreo, filtrarCorreoAcceso, filtrarNombre, filtrarTelefono, filtrarTelefonoEcuador } from './filtros'
import { telefonoEcuadorParaApi, validarCorreo, validarNombrePersona, validarTelefono, validarTelefonoEcuador } from './index'

describe('filtrarNombre', () => {
  it('quita números y símbolos', () => {
    expect(filtrarNombre('32432')).toBe('')
    expect(filtrarNombre('Ana123 Pérez!')).toBe('Ana Pérez')
  })
  it('conserva tildes, ñ, apóstrofo, punto y guion', () => {
    expect(filtrarNombre("José Núñez O'Brien-Ruiz Jr.")).toBe("José Núñez O'Brien-Ruiz Jr.")
  })
  it('no empieza con espacio ni símbolo y colapsa espacios dobles', () => {
    expect(filtrarNombre('  -Ana   Luz')).toBe('Ana Luz')
  })
  it('limita a 150 caracteres', () => {
    expect(filtrarNombre('a'.repeat(200))).toHaveLength(150)
  })
  it('lo que deja pasar es válido para el validador', () => {
    expect(validarNombrePersona(filtrarNombre('María  Pérez 99 <x>'))).toBe(true)
  })
})

describe('filtrarTelefono', () => {
  it('quita letras y símbolos', () => {
    expect(filtrarTelefono('dafsfasdf')).toBe('')
    expect(filtrarTelefono('099abc 123.4567')).toBe('099 1234567')
  })
  it('permite el + solo al inicio y los separadores válidos', () => {
    expect(filtrarTelefono('+593 (99) 123-4567')).toBe('+593 (99) 123-4567')
    expect(filtrarTelefono('099+123')).toBe('099123')
    expect(filtrarTelefono('++593')).toBe('+593')
  })
  it('limita a 20 caracteres', () => {
    expect(filtrarTelefono('1'.repeat(40))).toHaveLength(20)
  })
  it('lo que deja pasar es válido para el validador', () => {
    expect(validarTelefono(filtrarTelefono('(099) 123-4567 ext'))).toBe(true)
  })
})

describe('filtrarCorreo', () => {
  it('pasa a minúsculas y quita espacios y símbolos', () => {
    expect(filtrarCorreo("rdgfdsg{}''//'''///")).toBe('rdgfdsg')
    expect(filtrarCorreo(' Ana.Perez+x@Correo.COM ')).toBe('ana.perez+x@correo.com')
  })
  it('no deja puntos seguidos ni al inicio', () => {
    expect(filtrarCorreo('..ana...perez@x.com')).toBe('ana.perez@x.com')
  })
  it('deja una sola @', () => {
    expect(filtrarCorreo('a@b@c.com')).toBe('a@bc.com')
  })
  it('limita a 150 caracteres', () => {
    expect(filtrarCorreo('a'.repeat(200))).toHaveLength(150)
  })
  it('un correo escrito con normalidad pasa intacto y es válido', () => {
    expect(filtrarCorreo('ana@correo.com')).toBe('ana@correo.com')
    expect(validarCorreo(filtrarCorreo('Ana@Correo.com'))).toBe(true)
  })
})

describe('filtrarTelefonoEcuador', () => {
  it('quita letras y símbolos', () => {
    expect(filtrarTelefonoEcuador('dsfasdf')).toBe('')
    expect(filtrarTelefonoEcuador('99-123 4567')).toBe('991234567')
  })
  it('no admite el 0 inicial ni otro dígito que no sea 9 al empezar', () => {
    expect(filtrarTelefonoEcuador('0991234567')).toBe('991234567')
    expect(filtrarTelefonoEcuador('00991234567')).toBe('991234567')
    expect(filtrarTelefonoEcuador('5')).toBe('')
    expect(filtrarTelefonoEcuador('8123')).toBe('')
  })
  it('al pegar con el prefijo país deja solo los 9 dígitos', () => {
    expect(filtrarTelefonoEcuador('+593 99 123 4567')).toBe('991234567')
    expect(filtrarTelefonoEcuador('593991234567')).toBe('991234567')
  })
  it('limita a 9 dígitos', () => {
    expect(filtrarTelefonoEcuador('9912345678999')).toBe('991234567')
  })
})

describe('validarTelefonoEcuador', () => {
  it('acepta 9 dígitos que empiezan con 9', () => {
    expect(validarTelefonoEcuador('991234567')).toBe(true)
  })
  it.each(['99123456', '0991234567', '891234567', '99123456a', '9912345678'])('rechaza %s', (valor) => {
    expect(typeof validarTelefonoEcuador(valor)).toBe('string')
  })
  it('vacío: obligatorio por defecto y opcional si se indica', () => {
    expect(validarTelefonoEcuador('')).toBe('El teléfono es obligatorio.')
    expect(validarTelefonoEcuador('', { obligatorio: false })).toBe(true)
  })
  it('el valor para la API cumple el CHECK de la BD y el validador general', () => {
    const api = telefonoEcuadorParaApi('991234567')
    expect(api).toBe('+593991234567')
    expect(/^\+?[0-9]{7,15}$/.test(api)).toBe(true)
    expect(validarTelefono(api)).toBe(true)
  })
})

describe('filtrarCorreoAcceso', () => {
  it('no quita ningún carácter que el validador acepte', () => {
    const correo = "o'brien+ventas_1!#$%&*/=?^`{|}~-x@correo.com"
    expect(validarCorreo(correo)).toBe(true)
    expect(filtrarCorreoAcceso(correo)).toBe(correo)
  })
  it('quita espacios, pasa a minúsculas y limita a 150', () => {
    expect(filtrarCorreoAcceso(' Ana @Correo.COM ')).toBe('ana@correo.com')
    expect(filtrarCorreoAcceso('a'.repeat(200))).toHaveLength(150)
  })
})
