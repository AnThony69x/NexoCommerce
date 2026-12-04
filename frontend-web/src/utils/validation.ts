import isEmail from 'validator/lib/isEmail.js'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const TELEFONO_PATTERN = /^[+\d][\d\s().-]{6,19}$/

export const PASSWORD_MINIMO = 8
const CORREO_MAXIMO = 150
const NOMBRE_MAXIMO = 150
const PASSWORD_MAX_BYTES = 72
const PARTE_LOCAL_CORREO = /^[a-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z0-9!#$%&'*+\-/=?^_`{|}~]+)*$/i
const DOMINIO_CORREO = /^[a-z0-9.-]+$/i
const NOMBRE_REGISTRO = /^\p{L}\p{M}*(?:(?:[ '’-]+)?\p{L}\p{M}*)*$/u
const TELEFONO_REGISTRO = /^\+?[0-9]{7,15}$/

/** Días mínimos de anticipación para la fecha de entrega. */
export const DIAS_ANTICIPACION_ENTREGA = 3

export const MENSAJE_FECHA_ANTICIPACION =
  'Los pedidos deben realizarse con mínimo 3 días de anticipación.'

export function validarCorreo(valor: string): true | string {
  if (/\s/u.test(valor)) return 'El correo electrónico no debe contener espacios.'
  if (/ñ/i.test(valor)) return 'El correo electrónico no debe contener la letra ñ.'
  if (/\P{ASCII}/u.test(valor)) {
    return /\p{M}/u.test(valor.normalize('NFD'))
      ? 'El correo electrónico no debe contener letras con tilde.'
      : 'El correo electrónico no admite emojis ni otros caracteres Unicode.'
  }

  const [usuario, dominio, ...sobrantes] = valor.split('@')
  if (dominio === undefined) return 'El correo electrónico debe contener una arroba (@).'
  if (sobrantes.length) return 'El correo electrónico debe contener una sola arroba (@).'
  if (!usuario) return 'Ingresa el nombre de usuario antes de la arroba.'
  if (!dominio) return 'Ingresa un dominio después de la arroba.'
  if (valor.includes('..')) return 'El correo electrónico no debe contener puntos consecutivos.'
  if (valor.length > CORREO_MAXIMO) return `El correo electrónico admite hasta ${CORREO_MAXIMO} caracteres.`
  if (usuario.length > 64) return 'La parte del correo antes de la arroba admite hasta 64 caracteres.'
  if (usuario.startsWith('.') || usuario.endsWith('.')) {
    return 'El nombre de usuario del correo no puede empezar ni terminar con un punto.'
  }
  if (!PARTE_LOCAL_CORREO.test(usuario)) return 'El nombre de usuario del correo contiene caracteres no permitidos.'
  if (!DOMINIO_CORREO.test(dominio)) return 'El dominio solo admite letras, números, guiones y puntos.'
  if (!dominio.includes('.') || dominio.startsWith('.') || dominio.endsWith('.')) {
    return 'Ingresa un dominio completo, como ejemplo.com.'
  }
  return isEmail(valor, { allow_utf8_local_part: false }) ||
    'Revisa el dominio. Usa una extensión como .com y coloca los guiones dentro de cada segmento.'
}

export function reglaCorreoRequerido() {
  return {
    required: 'El correo electrónico es obligatorio.',
    validate: validarCorreo,
  }
}

export function reglaNombreRegistro() {
  return {
    validate(valor: string): true | string {
      const nombre = valor.trim().normalize('NFC')
      if (!nombre) return 'El nombre completo es obligatorio.'
      if ([...nombre].length > NOMBRE_MAXIMO) return `El nombre admite hasta ${NOMBRE_MAXIMO} caracteres.`
      if (/\p{N}/u.test(nombre)) return 'El nombre no debe contener números.'
      return NOMBRE_REGISTRO.test(nombre) ||
        'El nombre solo admite letras, espacios, guiones y apóstrofos.'
    },
  }
}

export function reglaPasswordRegistro() {
  return {
    required: 'La contraseña es obligatoria.',
    validate(valor: string): true | string {
      if ([...valor].length < PASSWORD_MINIMO) return `Debe tener al menos ${PASSWORD_MINIMO} caracteres.`
      if (valor.includes('\0')) return 'La contraseña no debe contener caracteres nulos.'
      return new TextEncoder().encode(valor).length <= PASSWORD_MAX_BYTES ||
        'La contraseña no puede superar 72 bytes. Las tildes y otros símbolos pueden ocupar más de un byte.'
    },
  }
}

export function reglaConfirmacionPassword(obtenerPassword: () => string) {
  return {
    required: 'Confirma tu contraseña.',
    validate: (valor: string) => valor === obtenerPassword() || 'Las contraseñas no coinciden.',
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

export function reglaTelefonoRegistro() {
  return {
    required: reglaTelefono().required,
    validate(valor: string): true | string {
      const telefono = valor.trim()
      if (!telefono) return 'El teléfono es obligatorio.'
      if (!/^\+?[0-9]+$/.test(telefono)) {
        return 'El teléfono solo admite números y un signo + al inicio, sin espacios ni separadores.'
      }
      return TELEFONO_REGISTRO.test(telefono) || 'El teléfono debe tener entre 7 y 15 dígitos.'
    },
  }
}

export function reglaTerminosRegistro() {
  return { required: 'Debes aceptar los términos y condiciones.' }
}

function aFechaLocal(valor: string): Date | null {
  const partes = valor.split('-')
  if (partes.length !== 3) return null
  const [anio, mes, dia] = partes.map(Number)
  if (
    !Number.isInteger(anio) ||
    !Number.isInteger(mes) ||
    !Number.isInteger(dia)
  ) {
    return null
  }
  const fecha = new Date(anio, mes - 1, dia)
  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    return null
  }
  return fecha
}

function aISOFechaLocal(fecha: Date): string {
  const mes = `${fecha.getMonth() + 1}`.padStart(2, '0')
  const dia = `${fecha.getDate()}`.padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

/** Fecha mínima de entrega (yyyy-mm-dd) calculada dinámicamente: hoy + 3 días. */
export function getMinimumDeliveryDate(desde: Date = new Date()): string {
  const minima = new Date(
    desde.getFullYear(),
    desde.getMonth(),
    desde.getDate() + DIAS_ANTICIPACION_ENTREGA,
  )
  return aISOFechaLocal(minima)
}

/** Validador para React Hook Form: true si es válida, mensaje si no. */
export function validarFechaEntrega(valor: string): true | string {
  if (!valor) return 'La fecha de entrega es obligatoria.'
  const fecha = aFechaLocal(valor)
  if (!fecha) return 'Ingresa una fecha válida.'
  return aISOFechaLocal(fecha) >= getMinimumDeliveryDate()
    ? true
    : MENSAJE_FECHA_ANTICIPACION
}

/** Cantidad segura: mínimo 1; si hay stock, lo respeta (0 = agotado). */
export function clampCantidad(cantidad: number, stock?: number): number {
  const segura = Number.isFinite(cantidad) ? Math.floor(cantidad) : 1
  if (stock !== undefined && stock <= 0) return 0
  const conMinimo = Math.max(1, segura)
  return stock === undefined ? conMinimo : Math.min(conMinimo, stock)
}

export function hayStock(stock: number | undefined): boolean {
  return (stock ?? 0) > 0
}
