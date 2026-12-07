import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import * as pagos from '../services/paymentsService'
import { ApiError } from '../types/api'
import { admiteReintentoPago, useOrderPaymentRetry } from './useOrderPaymentRetry'

vi.mock('../services/paymentsService', async importOriginal => ({
  ...await importOriginal<typeof pagos>(),
  consultarPagoPedido: vi.fn(),
  registrarPagoConConsulta: vi.fn(),
}))

const pedido = { estado: 'PENDIENTE', total: 25 } as const
const rechazado: pagos.PagoPedido = { id: 2, pedido_id: 7, estado: 'RECHAZADO', metodo: 'PASARELA', comprobante: null }
const activo: pagos.PagoPedido = { ...rechazado, id: 3, estado: 'PENDIENTE' }
beforeEach(() => vi.clearAllMocks())

it('habilita solo pedidos pendientes con lectura confirmada sin pago o con rechazo', () => {
  expect(admiteReintentoPago(pedido, null)).toBe(true)
  expect(admiteReintentoPago(pedido, rechazado)).toBe(true)
  expect(admiteReintentoPago(pedido, undefined)).toBe(false)
  expect(admiteReintentoPago({ ...pedido, estado: 'CANCELADO' }, null)).toBe(false)
  expect(admiteReintentoPago(pedido, activo)).toBe(false)
  expect(admiteReintentoPago(pedido, { ...activo, estado: 'APROBADO' })).toBe(false)
  expect(admiteReintentoPago(pedido, { ...activo, estado: 'REEMBOLSADO' })).toBe(false)
})

it.each([null, rechazado])('envía una sola vez sobre el pedido existente y conserva el monto', async pago => {
  vi.mocked(pagos.consultarPagoPedido).mockResolvedValue(pago)
  vi.mocked(pagos.registrarPagoConConsulta).mockResolvedValue({ pago: activo })
  const recargar = vi.fn()
  const { result } = renderHook(() => useOrderPaymentRetry('7', pedido, pago, recargar))
  act(() => result.current.setReferencia(' R-1 '))
  await act(async () => { await Promise.all([result.current.enviar(), result.current.enviar()]) })
  expect(pagos.consultarPagoPedido).toHaveBeenCalledExactlyOnceWith('7')
  expect(pagos.registrarPagoConConsulta).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    pedidoId: '7', referencia: 'R-1', monto: 25,
  }), pago?.id)
  expect(recargar).toHaveBeenCalledOnce()
  expect(result.current.mensaje).toMatch(/pendiente de revisión/i)
})

it('impide registrar si apareció un pago activo o el servidor deniega el pedido', async () => {
  vi.mocked(pagos.consultarPagoPedido).mockResolvedValueOnce(activo)
    .mockRejectedValueOnce(new ApiError(403, 'Pedido ajeno'))
  const recargar = vi.fn()
  const { result } = renderHook(() => useOrderPaymentRetry('7', pedido, null, recargar))
  act(() => result.current.setReferencia('R-1'))
  await act(() => result.current.enviar())
  expect(recargar).toHaveBeenCalledOnce()
  await act(() => result.current.enviar())
  expect(pagos.registrarPagoConConsulta).not.toHaveBeenCalled()
  expect(result.current.referencia).toBe('R-1')
})

it('conserva los datos ante un fallo de red en la consulta previa', async () => {
  vi.mocked(pagos.consultarPagoPedido).mockRejectedValue(new ApiError(0, 'Red interrumpida'))
  const { result } = renderHook(() => useOrderPaymentRetry('7', pedido, null, vi.fn()))
  act(() => result.current.setReferencia('R-1'))
  await act(() => result.current.enviar())
  expect(result.current.referencia).toBe('R-1')
  expect(result.current.error).toBeTruthy()
  expect(pagos.registrarPagoConConsulta).not.toHaveBeenCalled()
})

it('conserva la referencia ante 422 y admite otro intento cuando cambia el pago rechazado', async () => {
  const nuevoRechazo: pagos.PagoPedido = { ...rechazado, id: 4 }
  vi.mocked(pagos.consultarPagoPedido).mockResolvedValueOnce(rechazado).mockResolvedValueOnce(nuevoRechazo)
  vi.mocked(pagos.registrarPagoConConsulta)
    .mockRejectedValueOnce(new ApiError(422, 'Interno', { referencia_pasarela: ['Interno'] }))
    .mockResolvedValueOnce({ pago: activo })
  const { result, rerender } = renderHook(({ pago }) => useOrderPaymentRetry('7', pedido, pago, vi.fn()), {
    initialProps: { pago: rechazado },
  })
  act(() => result.current.setReferencia('R-1'))
  await act(() => result.current.enviar())
  expect(result.current.referencia).toBe('R-1')
  expect(result.current.campos.referencia).toBeTruthy()
  expect(result.current.campos.referencia).not.toContain('Interno')
  rerender({ pago: nuevoRechazo })
  await act(() => result.current.enviar())
  expect(pagos.registrarPagoConConsulta).toHaveBeenLastCalledWith(expect.objectContaining({ referencia: 'R-1' }), 4)
})
