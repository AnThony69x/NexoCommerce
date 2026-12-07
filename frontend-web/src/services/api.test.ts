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

  it.each(['/auth/login', '/auth/registro', '/auth/oauth', '/auth/login?x=1'])(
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

  it('en login se respeta el mensaje que mande el backend', async () => {
    responderCon(401, { success: false, message: 'Credenciales invalidas.' })
    const error = await apiClient.post('/auth/login', {}).catch((e: unknown) => e)
    expect((error as ApiError).message).toBe('Credenciales invalidas.')
  })

  it('los errores 422 conservan el detalle por campo', async () => {
    responderCon(422, { success: false, message: 'Datos inválidos', errors: { correo: ['Ya existe'] } })
    const error = await apiClient.post('/auth/registro', {}).catch((e: unknown) => e)
    expect((error as ApiError).status).toBe(422)
    expect((error as ApiError).errors).toEqual({ correo: ['Ya existe'] })
  })
})
