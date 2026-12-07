import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './api'
import { consultarPagoPedido, registrarPagoConConsulta } from './paymentsService'
import { ApiError } from '../types/api'

vi.mock('./api', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))

const datos = { pedidoId: '7', metodo: 'PASARELA', referencia: ' FICTICIA ', monto: 24.5 } as const
const pago = { id: 3, pedido_id: 7, estado: 'PENDIENTE', metodo: 'PASARELA', comprobante: null }
const respuesta = (data: unknown) => ({ data: { success: true, data } })

beforeEach(() => vi.resetAllMocks())

describe('resincronización de un pago', () => {
  it('recupera el estado tras perder la respuesta de registro y conserva el importe exacto', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new ApiError(0, 'Red interrumpida'))
    vi.mocked(apiClient.get).mockResolvedValue(respuesta(pago))
    await expect(registrarPagoConConsulta(datos)).resolves.toMatchObject({ pago })
    expect(apiClient.get).toHaveBeenCalledWith('/pedidos/7/pago')
    expect(apiClient.post).toHaveBeenCalledExactlyOnceWith('/pagos', {
      pedido_id: 7, metodo: 'PASARELA', monto: '24.50', referencia_pasarela: 'FICTICIA',
    })
  })

  it('conserva el aviso de pago activo y muestra el estado consultado', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new ApiError(400, 'Ya existe', undefined, 'PAG_PAGO_ACTIVO'))
    vi.mocked(apiClient.get).mockResolvedValue(respuesta({ ...pago, estado: 'APROBADO' }))
    await expect(registrarPagoConConsulta(datos)).resolves.toMatchObject({
      pago: { estado: 'APROBADO' }, aviso: expect.stringContaining('PAG_PAGO_ACTIVO'),
    })
  })

  it.each(['sin pago', 'lectura fallida'])('conserva el error y evita el reenvío si queda %s', async lectura => {
    const error = new ApiError(0, 'Red interrumpida')
    vi.mocked(apiClient.post).mockRejectedValue(error)
    if (lectura === 'sin pago') vi.mocked(apiClient.get).mockResolvedValue(respuesta(null))
    else vi.mocked(apiClient.get).mockRejectedValue(new ApiError(0, 'Red interrumpida'))
    await expect(registrarPagoConConsulta(datos)).rejects.toBe(error)
    expect(apiClient.post).toHaveBeenCalledTimes(1)
  })

  it('rechaza una respuesta de pago que corresponde a otro pedido', async () => {
    vi.mocked(apiClient.get).mockResolvedValue(respuesta({ ...pago, pedido_id: 8 }))
    await expect(consultarPagoPedido('7')).rejects.toThrow('no corresponde al pedido')
  })
})
