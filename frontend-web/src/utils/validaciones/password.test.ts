import { describe, expect, it } from 'vitest'
import {
  PASSWORD_MAX_BYTES,
  bytesUtf8,
  validarConfirmacionPassword,
  validarPasswordLogin,
  validarPasswordNueva,
} from './password'

describe('validarPasswordNueva', () => {
  it('acepta de 8 caracteres hasta 72 bytes', () => {
    expect(validarPasswordNueva('Abcdef1!')).toBe(true)
    expect(validarPasswordNueva('a'.repeat(PASSWORD_MAX_BYTES))).toBe(true)
  })

  it('rechaza vacía y corta', () => {
    expect(validarPasswordNueva('') as string).toContain('obligatoria')
    expect(validarPasswordNueva('abc123') as string).toContain('al menos 8')
  })

  it('mide el máximo en bytes y no en caracteres', () => {
    expect(validarPasswordNueva('a'.repeat(73)) as string).toContain('72 bytes')
    // 37 "ñ" son 37 caracteres pero 74 bytes.
    expect('ñ'.repeat(37)).toHaveLength(37)
    expect(bytesUtf8('ñ'.repeat(37))).toBe(74)
    expect(validarPasswordNueva('ñ'.repeat(37)) as string).toContain('72 bytes')
    // 18 emojis son 72 bytes: justo en el límite.
    expect(bytesUtf8('😀'.repeat(18))).toBe(72)
    expect(validarPasswordNueva('😀'.repeat(18))).toBe(true)
    expect(validarPasswordNueva('😀'.repeat(19)) as string).toContain('72 bytes')
  })
})

describe('validarConfirmacionPassword', () => {
  it('el mínimo cuenta caracteres Unicode: cuatro emojis no son ocho caracteres', () => {
    expect(validarPasswordNueva('😀😀😀😀')).toContain('al menos 8')
    expect(validarPasswordNueva('😀'.repeat(8))).toBe(true)
  })

  it('el límite de 72 bytes: 71 y 72 pasan, 73 no', () => {
    expect(validarPasswordNueva('a'.repeat(71))).toBe(true)
    expect(validarPasswordNueva('a'.repeat(72))).toBe(true)
    expect(validarPasswordNueva('a'.repeat(73))).toContain('demasiado larga')
    expect(validarPasswordNueva('ñ'.repeat(36))).toBe(true)
    expect(validarPasswordNueva('ñ'.repeat(37))).toContain('demasiado larga')
  })

  it('los espacios cuentan como caracteres', () => {
    expect(validarPasswordNueva('        ')).toBe(true)
  })

  it('exige que coincida', () => {
    expect(validarConfirmacionPassword('Abcdef1!', 'Abcdef1!')).toBe(true)
    expect(validarConfirmacionPassword('Abcdef1?', 'Abcdef1!')).toBe('Las contraseñas no coinciden.')
    expect(validarConfirmacionPassword('', 'Abcdef1!') as string).toContain('Confirma')
  })
})

describe('validarPasswordLogin', () => {
  it('solo exige que no esté vacía', () => {
    expect(validarPasswordLogin('x')).toBe(true)
    expect(validarPasswordLogin('')).not.toBe(true)
  })
})
