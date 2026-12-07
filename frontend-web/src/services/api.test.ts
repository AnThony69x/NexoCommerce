import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cargarToken, guardarToken } from '../storage/tokenStore'
import { ApiError } from '../types/api'
import { SESION_EXPIRADA_EVENTO, apiClient } from './api'

const adaptadorOriginal = apiClient.defaults.adapter

/** Hace que la próxima petición responda con el estado y cuerpo indicados. */
function responderCon(status: number, data: unknown) {
  const adaptador: AxiosAdapter = (config: InternalAxiosRequestConfig) =>
    Promise.reject(
      new AxiosError('fallo', 'ERR_BAD_REQUEST', config, null, {
        status,
        statusText: '',
        headers: {},
        config,
        data,
      }),
    )
  apiClient.defaults.adapter = adaptador
}

describe('apiClient: errores 401', () => {
  const alExpirar = vi.fn()

  beforeEach(() => {
    localStorage.clear()
    guardarToken('token-real-123')
    alExpirar.mockClear()
    window.addEventListener(SESION_EXPIRADA_EVENTO, alExpirar)
  })

  afterEach(() => {
    window.removeEventListener(SESION_EXPIRADA_EVENTO, alExpirar)
    apiClient.defaults.adapter = adaptadorOriginal
  })

  it('un 401 en una ruta normal es sesión expirada: limpia el token y avisa', async () => {
    responderCon(401, { success: false, message: 'Unauthenticated.' })
    await expect(apiClient.get('/pedidos')).rejects.toMatchObject({ status: 401 })
    expect(cargarToken()).toBeNull()
    expect(alExpirar).toHaveBeenCalledTimes(1)
  })

  it.each(['/auth/login', 'auth/login', '/auth/login?x=1'])(
    'un 401 en %s son credenciales incorrectas: no toca la sesión',
    async (ruta) => {
      responderCon(401, { success: false })
      const error = await apiClient.post(ruta, {}).catch((e: unknown) => e)
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).message).toBe('Correo o contraseña incorrectos.')
      expect(cargarToken()).toBe('token-real-123')
      expect(alExpirar).not.toHaveBeenCalled()
    },
  )

  it.each(['/auth/registro', '/auth/oauth'])('un 401 en %s no habla de contraseña y no toca la sesión', async (ruta) => {
    responderCon(401, { success: false })
    const error = await apiClient.post(ruta, {}).catch((e: unknown) => e)
    expect((error as ApiError).message).toBe('No se pudo completar el acceso. Revisa los datos e inténtalo de nuevo.')
    expect(cargarToken()).toBe('token-real-123')
    expect(alExpirar).not.toHaveBeenCalled()
  })

  it.each(['/admin/auth/login', '/pedidos/auth/registro', '/auth/login-extra'])(
    'un 401 en %s (ruta distinta con final parecido) sí expira la sesión',
    async (ruta) => {
      responderCon(401, { success: false })
      await apiClient.post(ruta, {}).catch(() => undefined)
      expect(cargarToken()).toBeNull()
      expect(alExpirar).toHaveBeenCalledTimes(1)
    },
  )

  it('un 401 en una URL absoluta de otro origen sí expira la sesión', async () => {
    responderCon(401, { success: false })
    await apiClient.post('https://otro-servidor.example/auth/login', {}).catch(() => undefined)
    expect(cargarToken()).toBeNull()
    expect(alExpirar).toHaveBeenCalledTimes(1)
  })

  it('en 5xx nunca muestra el texto del servidor', async () => {
    responderCon(500, { success: false, message: 'SQLSTATE[08006] conexión rechazada en 10.0.0.5' })
    const error = await apiClient.get('/productos').catch((e: unknown) => e)
    expect((error as ApiError).message).toBe('Error interno del servidor. Intenta nuevamente más tarde.')
  })

  it('con código de negocio usa el texto del catálogo, no el del backend', async () => {
    responderCon(400, { success: false, message: 'Stock insuficiente.', codigo_error: 'CAR_SIN_STOCK' })
    const error = await apiClient.post('/carrito/items', {}).catch((e: unknown) => e)
    expect((error as ApiError).message).toContain('No hay stock suficiente')
    expect((error as ApiError).codigoError).toBe('CAR_SIN_STOCK')
  })

  it.each(['constructor', '__proto__'])('un codigo_error "%s" usa el texto del estado, no una propiedad del prototipo', async (codigo) => {
    responderCon(400, { success: false, message: 'x', codigo_error: codigo })
    const error = await apiClient.post('/pedidos', {}).catch((e: unknown) => e)
    expect(typeof (error as ApiError).message).toBe('string')
    expect((error as ApiError).message).toBe('No se pudo completar la solicitud.')
  })

  it('sin código de negocio, un 4xx no copia el texto del backend', async () => {
    responderCon(409, { success: false, message: 'SQLSTATE[23505] llave duplicada en users_email_key' })
    const error = await apiClient.post('/usuarios', {}).catch((e: unknown) => e)
    expect((error as ApiError).message).toBe('No se pudo completar la solicitud.')
  })

  it('los errores 422 conservan el detalle por campo', async () => {
    responderCon(422, { success: false, message: 'Datos inválidos', errors: { correo: ['Ya existe'] } })
    const error = await apiClient.post('/auth/registro', {}).catch((e: unknown) => e)
    expect((error as ApiError).status).toBe(422)
    expect((error as ApiError).errors).toEqual({ correo: ['Ya existe'] })
  })
})
