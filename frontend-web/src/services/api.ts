/**
 * Cliente HTTP base (Axios) para la API del backend Laravel (/api/v1).
 *
 * Responsabilidades:
 *  - baseURL ÚNICAMENTE desde VITE_API_URL (via config/app.ts). No se
 *    hardcodea ninguna IP/localhost: así soporta backend local o remoto (LAN).
 *  - Header por defecto Accept; Axios serializa JSON y el navegador define
 *    el boundary correcto para cuerpos multipart/form-data.
 *  - Timeout razonable.
 *  - Envío automático del token Bearer (Authorization) vía tokenStore.
 *  - Normalización global de errores HTTP (401/403/422/500 y red) a ApiError.
 *
 * Si VITE_API_URL no está definida, config/app.ts emite un error de desarrollo
 * (solo en dev) y las peticiones quedarán sin base (se verá como error de red).
 *
 * Este módulo SOLO normaliza y propaga errores; nunca muestra alert() ni UI.
 * Los componentes/servicios decidirán cómo presentarlos (con useAsync, etc.).
 *
 * IMPORTANTE: módulos ya integrados con este cliente: categorías, productos y
 * auth (decisión mock/real en sus repositorios). Pendientes: carrito, pedidos,
 * pagos y admin, que aún usan datos locales.
 */
import axios, { AxiosError } from 'axios'
import { config } from '../config/app'
import { cargarToken, limpiarToken } from '../storage/tokenStore'
import { ApiError, type ApiErrorForma } from '../types/api'

// baseURL estrictamente desde el entorno. Si falta, config/app.ts ya avisó en dev.
const baseURL = config.apiUrl

export const apiClient = axios.create({
  baseURL,
  // 30 s: el backend de desarrollo (Laravel artisan serve) puede tardar
  // ~10 s en escribir y registrar un usuario; con 15 s el cliente cortaba
  // la peticion aunque el servidor ya hubiera respondido.
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
})

// Adjunta el token Bearer si existe sesión. El token vive en tokenStore:
// simulado en modo mock, o el token Sanctum real en modo backend.
apiClient.interceptors.request.use((request) => {
  const token = cargarToken()
  if (token) {
    request.headers.set('Authorization', `Bearer ${token}`)
  }
  return request
})

/** Nombre del evento global que anuncia "la sesión ya no es válida". */
export const SESION_EXPIRADA_EVENTO = 'nexo:sesion-expirada'

/**
 * Rutas de acceso: un 401 aquí significa "credenciales incorrectas", no "sesión expirada".
 * Si se tratara como sesión expirada, equivocarse de contraseña cerraría una sesión que no existe.
 */
const RUTAS_DE_ACCESO = ['/auth/login', '/auth/registro', '/auth/oauth']

/**
 * Ruta de acceso exacta de una petición, o `undefined` si no es de acceso.
 * Se resuelve la URL contra la base efectiva de Axios (`config.baseURL`) y se exige el mismo origen
 * y la misma ruta: una URL absoluta de otro servidor o una ruta distinta con el mismo final no cuentan.
 */
function rutaDeAcceso(config: { baseURL?: string; url?: string } | undefined): string | undefined {
  try {
    const base = new URL((config?.baseURL ?? '').replace(/\/+$/, '') + '/', window.location.origin)
    const url = config?.url ?? ''
    const destino = /^[a-z][a-z\d+.-]*:/i.test(url) ? new URL(url) : new URL(url.replace(/^\/+/, ''), base)
    if (destino.origin !== base.origin) return undefined
    const ruta = destino.pathname.replace(/\/+$/, '')
    const prefijo = base.pathname.replace(/\/+$/, '')
    return RUTAS_DE_ACCESO.find((acceso) => ruta === `${prefijo}${acceso}`)
  } catch {
    return undefined
  }
}

/** Texto seguro para un 401 de acceso: cada flujo habla de lo suyo. */
function mensajeAccesoFallido(acceso: string): string {
  return acceso === '/auth/login'
    ? 'Correo o contraseña incorrectos.'
    : 'No se pudo completar el acceso. Revisa los datos e inténtalo de nuevo.'
}

/** Mensaje global por código HTTP. Solo normalización, sin UI. */
function mensajePorEstado(status: number): string {
  switch (status) {
    case 401:
      return 'Tu sesión expiró o no es válida. Inicia sesión de nuevo.'
    case 403:
      return 'No tienes permisos para realizar esta acción.'
    case 422:
      return 'Revisa los datos enviados: algunos campos no son válidos.'
    case 500:
      return 'Error interno del servidor. Intenta nuevamente más tarde.'
    default:
      return 'No se pudo completar la solicitud.'
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiErrorForma>
      const status = axiosError.response?.status ?? 0

      const acceso = status === 401 ? rutaDeAcceso(axiosError.config) : undefined
      const accesoFallido = acceso !== undefined

      // 401 = token inválido/expirado: se limpia para forzar re-login.
      // En login, registro y OAuth un 401 es solo "credenciales incorrectas": no toca la sesión.
      if (status === 401 && !accesoFallido) {
        limpiarToken()
        // El token solo no basta: la UI (AuthContext) seguiría viendo usuario.
        // Se anuncia el evento para que cierre también la sesión visible.
        window.dispatchEvent(new Event(SESION_EXPIRADA_EVENTO))
      }

      // Política de mensajes seguros: muchas pantallas muestran `ApiError.message` tal cual, así que el
      // texto que sale de aquí ya debe ser seguro. Solo se conserva el mensaje del backend cuando trae un
      // `codigo_error` (error de negocio que el backend redacta a propósito); sin código, o en 5xx, se
      // usa un texto propio. Los accesos fallidos usan el texto de su flujo.
      const codigo = axiosError.response?.data?.codigo_error
      const mensajeBackend = axiosError.response?.data?.message
      const message =
        status < 500 && codigo && typeof mensajeBackend === 'string' && mensajeBackend
          ? mensajeBackend
          : accesoFallido
            ? mensajeAccesoFallido(acceso)
            : mensajePorEstado(status)

      // En 422 el backend además envía `errors` (validación campo a campo);
      // en 400 puede enviar `codigo_error` (regla de negocio, p. ej.
      // PED_PRECIO_CAMBIADO) que la UI necesita para reaccionar.
      throw new ApiError(
        status,
        message,
        axiosError.response?.data?.errors,
        axiosError.response?.data?.codigo_error,
      )
    }

    // Sin respuesta del servidor (red caída, timeout, CORS bloqueado, etc.).
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión.')
  },
)
