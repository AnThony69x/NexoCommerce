import { act, renderHook } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { registrarPago } from '../services/paymentsService'
import { ApiError } from '../types/api'
import { admiteReintentoPago, useOrderPaymentRetry } from './useOrderPaymentRetry'

vi.mock('../services/paymentsService', () => ({ registrarPago: vi.fn() }))

const pedido = { estado: 'PENDIENTE', pago_estado: 'RECHAZADO', total: 25 } as const

it('solo admite reintento de un pago rechazado en un pedido pendiente', () => {
  expect(admiteReintentoPago(pedido)).toBe(true)
  expect(admiteReintentoPago({ ...pedido, estado: 'CANCELADO' })).toBe(false)
  expect(admiteReintentoPago({ ...pedido, pago_estado: 'PENDIENTE' })).toBe(false)
  expect(admiteReintentoPago({ ...pedido, pago_estado: 'APROBADO' })).toBe(false)
})

it('valida referencia, evita llamadas simultáneas y conserva el dato ante un 422', async () => {
  const servicio = vi.mocked(registrarPago)
  servicio.mockReset().mockRejectedValueOnce(new ApiError(422, 'Interno', { referencia_pasarela: ['Interno'] }))
    .mockResolvedValueOnce(undefined)
  const recargar = vi.fn()
  const { result } = renderHook(() => useOrderPaymentRetry('2', pedido, recargar))
  await act(() => result.current.enviar())
  expect(result.current.campos.referencia).toBeTruthy()
  expect(servicio).not.toHaveBeenCalled()
  act(() => result.current.setReferencia(' R-1 '))
  await act(async () => { await Promise.all([result.current.enviar(), result.current.enviar()]) })
  expect(servicio).toHaveBeenCalledTimes(1)
  expect(result.current.referencia).toBe(' R-1 ')
  expect(result.current.campos.referencia).toBeTruthy()
  expect(result.current.campos.referencia).not.toContain('Interno')
  expect(recargar).not.toHaveBeenCalled()
  await act(() => result.current.enviar())
  expect(recargar).toHaveBeenCalledOnce()
  expect(servicio).toHaveBeenLastCalledWith(expect.objectContaining({ referencia: 'R-1', monto: 25 }))
  await act(() => result.current.enviar())
  expect(servicio).toHaveBeenCalledTimes(2)
})

it('permite volver a intentar cuando el servidor trae un nuevo pago rechazado', async () => {
  const servicio = vi.mocked(registrarPago)
  servicio.mockReset().mockResolvedValue(undefined)
  const recargar = vi.fn()
  const { result, rerender } = renderHook(({ actual }) => useOrderPaymentRetry('2', actual, recargar), {
    initialProps: { actual: pedido as Parameters<typeof useOrderPaymentRetry>[1] },
  })
  act(() => result.current.setReferencia('R-2'))
  await act(() => result.current.enviar())
  expect(result.current.registrado).toBe(true)
  rerender({ actual: { ...pedido, pago_estado: 'PENDIENTE' } })
  expect(result.current.habilitado).toBe(false)
  rerender({ actual: { ...pedido } })
  expect(result.current.registrado).toBe(false)
  act(() => result.current.setReferencia('R-3'))
  await act(() => result.current.enviar())
  expect(servicio).toHaveBeenCalledTimes(2)
})
