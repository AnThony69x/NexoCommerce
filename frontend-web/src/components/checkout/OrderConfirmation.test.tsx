import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import OrderConfirmation, { type PedidoConfirmado } from './OrderConfirmation'

const pedido = (extra: Partial<PedidoConfirmado> = {}): PedidoConfirmado => ({
  pedidoId: '9',
  numero: '#9',
  clienteNombre: 'Ana Pérez',
  datos: { tipoEntrega: 'RETIRO', telefono: '0991234567', direccion: '', fechaEntrega: '2026-12-20' },
  metodoPago: 'PASARELA',
  subtotal: 16,
  envio: 2,
  total: 18,
  ...extra,
})

const abrir = (p: PedidoConfirmado, alReintentar = vi.fn(), reintentando = false) =>
  render(
    <MemoryRouter>
      <OrderConfirmation pedido={p} onReintentarPago={alReintentar} reintentando={reintentando} />
    </MemoryRouter>,
  )

describe('OrderConfirmation', () => {
  it('muestra los datos del pedido y confirma que el pago quedó pendiente', () => {
    abrir(pedido())
    expect(screen.getByRole('heading', { level: 1, name: 'Gracias por tu compra' })).toBeTruthy()
    expect(screen.getByText('#9')).toBeTruthy()
    expect(screen.getByText('Retiro en tienda')).toBeTruthy()
    expect(screen.getByText('Referencia de pago')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('pago quedó pendiente de revisión')
    expect(screen.queryByRole('button', { name: /Reintentar/ })).toBeNull()
  })

  it('con entrega a domicilio muestra la dirección y con transferencia lo indica', () => {
    abrir(pedido({ metodoPago: 'TRANSFERENCIA', datos: { tipoEntrega: 'DOMICILIO', telefono: '0991234567', direccion: 'Av. Central 123', fechaEntrega: '2026-12-20' } }))
    expect(screen.getByText('Av. Central 123')).toBeTruthy()
    expect(screen.getByText('Transferencia')).toBeTruthy()
  })

  it('si el pago falló lo avisa como alerta y permite reintentar', () => {
    const alReintentar = vi.fn()
    abrir(pedido({ errorPago: 'Referencia ya usada.' }), alReintentar)
    expect(screen.getByRole('alert').textContent).toContain('Referencia ya usada.')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar registro del pago' }))
    expect(alReintentar).toHaveBeenCalledTimes(1)
  })

  it('mientras reintenta deshabilita el botón', () => {
    abrir(pedido({ errorPago: 'x' }), vi.fn(), true)
    expect((screen.getByRole('button', { name: 'Reintentando…' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('ofrece ver los pedidos y volver al inicio', () => {
    abrir(pedido())
    expect(screen.getByRole('link', { name: 'Ver mis pedidos' }).getAttribute('href')).toBe('/pedidos')
    expect(screen.getByRole('link', { name: 'Volver al inicio' }).getAttribute('href')).toBe('/')
  })
})
