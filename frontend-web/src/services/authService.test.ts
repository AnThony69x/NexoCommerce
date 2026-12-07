import { afterEach, expect, it, vi } from 'vitest'
import { guardarToken, limpiarToken } from '../storage/tokenStore'
import { apiClient } from './api'
import { cerrarSesion } from './authService'

const adapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = adapter
  vi.restoreAllMocks()
  localStorage.clear()
})

it('revoca el token de la sesión aunque el cierre local lo borre antes de enviar la solicitud', async () => {
  guardarToken('token-ficticio-de-salida')
  const registrarPeticion = vi.fn(async (config) => ({
    data: { success: true }, status: 200, statusText: 'OK', headers: {}, config,
  }))
  apiClient.defaults.adapter = registrarPeticion

  const revocacion = cerrarSesion()
  limpiarToken()
  await revocacion

  expect(registrarPeticion).toHaveBeenCalledTimes(1)
  const config = registrarPeticion.mock.calls[0]?.[0]
  expect(config?.url).toBe('/auth/logout')
  expect(config?.headers.get('Authorization')).toBe('Bearer token-ficticio-de-salida')
})
