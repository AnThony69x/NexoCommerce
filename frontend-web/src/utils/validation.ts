/**
 * Reglas de validación reutilizables (mock, coherentes con el negocio).
 * Fuente única para formularios con React Hook Form. El backend deberá
 * reimplementar obligatoriamente estas mismas reglas del lado servidor.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const TELEFONO_PATTERN = /^[+\d][\d\s().-]{6,19}$/

export const PASSWORD_MINIMO = 8

export { DIAS_ANTICIPACION_ENTREGA, MENSAJE_FECHA_ANTICIPACION } from './validaciones/entrega'

export function reglaCorreoRequerido() {
  return {
    required: 'El correo es obligatorio.',
    pattern: { value: EMAIL_PATTERN, message: 'Ingresa un correo válido.' },
  }
}

export function reglaPasswordRegistro() {
  return {
    required: 'La contraseña es obligatoria.',
    minLength: {
      value: PASSWORD_MINIMO,
      message: `Debe tener al menos ${PASSWORD_MINIMO} caracteres.`,
    },
  }
}

/** En login no se exige longitud: la decide el servidor con sus credenciales. */
export function reglaPasswordLogin() {
  return { required: 'La contraseña es obligatoria.' }
}

export function reglaTelefono() {
  return {
    required: 'El teléfono es obligatorio.',
    pattern: { value: TELEFONO_PATTERN, message: 'Ingresa un teléfono válido.' },
  }
}

// Las reglas de fecha de entrega y de cantidad viven ahora en `utils/validaciones/` (fuente única). Estos alias
// conservan los nombres antiguos para quien aún los importe.
export { fechaMinimaEntrega as getMinimumDeliveryDate, validarFechaEntrega } from './validaciones/entrega'
export { limitarCantidad as clampCantidad } from './validaciones/numeros'

export function hayStock(stock: number | undefined): boolean {
  return (stock ?? 0) > 0
}
