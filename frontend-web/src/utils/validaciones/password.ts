import type { Resultado } from './texto'

export const PASSWORD_MIN = 8
/** bcrypt solo usa los primeros 72 BYTES de la contraseña: más allá se ignora en silencio. */
export const PASSWORD_MAX_BYTES = 72

/** Bytes que ocupa el texto en UTF-8 (una tilde ocupa 2 y un emoji 4, por eso no sirve `length`). */
export function bytesUtf8(valor: string): number {
  return new TextEncoder().encode(valor).length
}

/** Contraseña nueva (registro o cambio): mínimo 8 caracteres (como `min:8` de Laravel, que cuenta caracteres Unicode, no unidades UTF-16) y máximo 72 bytes. */
export function validarPasswordNueva(valor: string): Resultado {
  if (!valor) return 'La contraseña es obligatoria.'
  if ([...valor].length < PASSWORD_MIN) return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`
  if (bytesUtf8(valor) > PASSWORD_MAX_BYTES) {
    return `La contraseña es demasiado larga: el máximo es ${PASSWORD_MAX_BYTES} bytes (las tildes y los emojis ocupan más de uno).`
  }
  return true
}

/** La confirmación debe coincidir con la contraseña escrita arriba. */
export function validarConfirmacionPassword(confirmacion: string, password: string): Resultado {
  if (!confirmacion) return 'Confirma la contraseña.'
  return confirmacion === password ? true : 'Las contraseñas no coinciden.'
}

/** En login no se exige formato: lo decide el servidor con las credenciales. */
export function validarPasswordLogin(valor: string): Resultado {
  return valor ? true : 'La contraseña es obligatoria.'
}
