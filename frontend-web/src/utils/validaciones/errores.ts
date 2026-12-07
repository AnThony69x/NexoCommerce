import { ApiError } from '../../types/api'

/** Mensajes claros para los códigos de negocio del backend (`codigo_error`). */
const MENSAJES_CODIGO: Record<string, string> = {
  PED_PRECIO_CAMBIADO: 'El precio de algún producto cambió. Revisa el total actualizado y confirma de nuevo.',
  CAR_SIN_STOCK: 'No hay stock suficiente de uno de los productos. Ajusta la cantidad e inténtalo otra vez.',
}

const MENSAJES_ESTADO: Record<number, string> = {
  0: 'No pudimos conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.',
  401: 'Tu sesión expiró. Inicia sesión de nuevo para continuar.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'No encontramos lo que buscabas. Puede que ya no esté disponible.',
  409: 'Esta acción ya se realizó o entra en conflicto con otra. Recarga e inténtalo de nuevo.',
  413: 'El archivo es demasiado grande.',
  422: 'Revisa los datos marcados: algunos campos no son válidos.',
  429: 'Hiciste demasiados intentos. Espera un momento e inténtalo otra vez.',
  500: 'Ocurrió un problema en nuestro servidor. Inténtalo de nuevo en unos minutos.',
  502: 'El servidor no está disponible en este momento. Inténtalo de nuevo en unos minutos.',
  503: 'El servicio está en mantenimiento. Inténtalo de nuevo en unos minutos.',
}

/** Mensaje final para el usuario, a partir de cualquier error capturado. */
export function mensajeDeError(error: unknown, porDefecto = 'No se pudo completar la acción. Inténtalo de nuevo.'): string {
  if (error instanceof ApiError) {
    // Con código de negocio, el mensaje ya viene curado por el backend (el interceptor de api.ts lo conserva solo en ese caso).
    if (error.codigoError && error.status < 500) return MENSAJES_CODIGO[error.codigoError] ?? error.message
    // Sin código nunca se muestra el texto del servidor (podría traer detalles internos): solo textos propios por estado.
    return MENSAJES_ESTADO[error.status] ?? (error.status >= 500 ? MENSAJES_ESTADO[500] : porDefecto)
  }
  return porDefecto
}

/** Texto de campo apto para mostrar: descarta los mensajes técnicos o sin traducir del servidor. */
function mensajeCampoSeguro(mensaje: string): string {
  const tecnico = /^The\b/.test(mensaje) || /SQLSTATE|Exception|stack|\bat \//i.test(mensaje) || mensaje.length > 200
  return tecnico ? 'El valor ingresado no es válido.' : mensaje
}

/**
 * Errores 422 por campo: `{ campoDelBackend: ['mensaje', …] }`.
 * Se valida la forma en ejecución: un cuerpo inesperado (null, textos sueltos, números)
 * se ignora en vez de lanzar una excepción que taparía el error original.
 */
export function erroresDeServidor(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError) || error.status !== 422) return {}
  const crudo: unknown = error.errors
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return {}
  const resultado: Record<string, string[]> = {}
  for (const [campo, valor] of Object.entries(crudo)) {
    const mensajes = (Array.isArray(valor) ? valor : [valor]).filter(
      (m): m is string => typeof m === 'string' && m.trim() !== '',
    )
    if (mensajes.length > 0) resultado[campo] = mensajes.map(mensajeCampoSeguro)
  }
  return resultado
}

type SetError<T extends string> = (campo: T, error: { type: string; message: string }) => void

/** Convierte los índices de una ruta en `*`: `items.0.cantidad` → `items.*.cantidad`. */
function comodin(ruta: string): string {
  return ruta.replace(/\.\d+(?=\.|$)/g, '.*')
}

/** Resuelve el campo del formulario para un error del backend, con o sin índices. */
function campoDe<T extends string>(campoApi: string, mapa: Record<string, T | ((indices: number[]) => T)>): T | undefined {
  const destino = mapa[campoApi] ?? mapa[comodin(campoApi)]
  if (destino === undefined) return undefined
  if (typeof destino !== 'function') return destino
  const indices = [...campoApi.matchAll(/\.(\d+)(?=\.|$)/g)].map((m) => Number(m[1]))
  return destino(indices)
}

/**
 * Pasa los errores de campo del backend (422) a React Hook Form.
 *
 * `mapa` traduce el nombre del backend al del formulario. Admite:
 *  - nombres simples: `{ telefono_contacto: 'telefono' }`;
 *  - varios nombres hacia el mismo campo: `{ correo: 'email', email: 'email' }`;
 *  - rutas anidadas con comodín: `{ 'items.*.cantidad': (i) => \`cantidad_${i[0]}\` }`
 *    (el backend manda `items.0.cantidad`; la función recibe los índices `[0]`).
 *
 * Devuelve los mensajes que no tuvieron campo en el formulario, para mostrarlos en un resumen.
 */
export function aplicarErroresServidor<T extends string>(
  setError: SetError<T>,
  error: unknown,
  mapa: Record<string, T | ((indices: number[]) => T)>,
): string[] {
  const huerfanos: string[] = []
  // Varios errores hacia el mismo control se juntan: antes el último pisaba al primero.
  const porCampo = new Map<T, string[]>()
  for (const [campoApi, mensajes] of Object.entries(erroresDeServidor(error))) {
    const campo = campoDe(campoApi, mapa)
    if (campo) porCampo.set(campo, [...(porCampo.get(campo) ?? []), ...mensajes])
    else huerfanos.push(...mensajes)
  }
  for (const [campo, mensajes] of porCampo) {
    setError(campo, { type: 'server', message: [...new Set(mensajes)].join(' ') })
  }
  return [...new Set(huerfanos)]
}
