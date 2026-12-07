import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import CheckoutPage from './CheckoutPage'

const crearPedido = vi.fn()
const registrarPago = vi.fn()
const consultarPago = vi.fn()
const pagoPendiente = { id: 2, pedido_id: 9, estado: 'PENDIENTE', metodo: 'PASARELA', comprobante: null }

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { nombre_completo: 'Ana Pérez', correo: 'ana@correo.com', telefono: '' } }),
}))
vi.mock('../../hooks/useCart', () => ({
  useCart: () => ({
    items: [{ id: '1', nombre: 'Torta', cantidad: 2, precioUnitario: 8 }],
    subtotal: 16,
    total: 16,
    clearCart: vi.fn().mockResolvedValue(undefined),
    recargar: vi.fn().mockResolvedValue(undefined),
  }),
}))
vi.mock('../../services/ordersService', () => ({ crearPedido: (...a: unknown[]) => crearPedido(...a) }))
vi.mock('../../services/paymentsService', async importOriginal => ({
  ...await importOriginal<typeof import('../../services/paymentsService')>(),
  registrarPagoConConsulta: (...a: unknown[]) => registrarPago(...a),
  consultarPagoPedido: (...a: unknown[]) => consultarPago(...a),
}))

function fechaValida() {
  const d = new Date()
  d.setDate(d.getDate() + 5)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function abrir() {
  render(
    <MemoryRouter>
      <CheckoutPage />
    </MemoryRouter>,
  )
}

function llenar({ telefono = '(099) 123-4567', referencia = 'REF-12345' } = {}) {
  fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: telefono } })
  fireEvent.change(screen.getByLabelText(/Selecciona una fecha/), { target: { value: fechaValida() } })
  fireEvent.change(document.getElementById('checkout-referencia') as HTMLElement, { target: { value: referencia } })
}

describe('CheckoutPage', () => {
  beforeEach(() => {
    crearPedido.mockReset()
    registrarPago.mockReset()
    consultarPago.mockReset()
  })

  it('no envía el pedido si falta la referencia de pago y lo explica junto al campo', async () => {
    abrir()
    llenar({ referencia: '' })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))
    await waitFor(() => expect(document.getElementById('checkout-referencia')?.getAttribute('aria-invalid')).toBe('true'))
    expect(document.getElementById('checkout-referencia-error')).not.toBeNull()
    expect(crearPedido).not.toHaveBeenCalled()
  })

  it('envía el teléfono normalizado y muestra la confirmación', async () => {
    crearPedido.mockResolvedValue({ id: '9', numero: '#9', subtotal: 16, total: 16 })
    registrarPago.mockResolvedValue({ pago: pagoPendiente })
    abrir()
    llenar()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))
    await waitFor(() => expect(crearPedido).toHaveBeenCalledTimes(1))
    expect(crearPedido.mock.calls[0][0]).toMatchObject({ clienteTelefono: '0991234567', direccion: '' })
    await waitFor(() => expect(registrarPago).toHaveBeenCalledTimes(1))
    expect(registrarPago.mock.calls[0][0]).toMatchObject({ pedidoId: '9', metodo: 'PASARELA', referencia: 'REF-12345' })
  })

  it('pega el error 422 a su campo y no filtra el texto técnico del servidor', async () => {
    crearPedido.mockRejectedValue(
      new ApiError(422, 'Los datos no son validos', { telefono_contacto: ['The telefono contacto field must not be greater than 20 characters.'] }),
    )
    abrir()
    llenar()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))
    const campo = await screen.findByLabelText(/Teléfono/)
    await waitFor(() => expect(campo.getAttribute('aria-invalid')).toBe('true'))
    expect(screen.queryByText(/The telefono contacto/)).toBeNull()
    expect(document.activeElement).toBe(campo)
    expect(screen.getAllByText('El valor ingresado no es válido.').length).toBeGreaterThan(0)
  })

  it('con precio cambiado muestra el texto propio del catálogo', async () => {
    crearPedido.mockRejectedValue(new ApiError(400, 'El precio del carrito cambio.', undefined, 'PED_PRECIO_CAMBIADO'))
    abrir()
    llenar()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))
    expect(await screen.findByText(/El precio cambió/)).toBeTruthy()
  })

  it('ante una creación incierta dirige a Mis pedidos y evita otro envío', async () => {
    crearPedido.mockRejectedValue(new ApiError(0, 'Red interrumpida'))
    abrir()
    llenar()
    const boton = screen.getByRole<HTMLButtonElement>('button', { name: 'Confirmar pedido' })
    fireEvent.click(boton)
    expect(await screen.findByRole('link', { name: 'Ver mis pedidos' })).toBeTruthy()
    expect(boton.disabled).toBe(true)
    fireEvent.click(boton)
    expect(crearPedido).toHaveBeenCalledTimes(1)
    expect(registrarPago).not.toHaveBeenCalled()
  })

  it('consulta el pago antes de reintentar y muestra el estado encontrado sin reenviar', async () => {
    crearPedido.mockResolvedValue({ id: '9', numero: '#9', subtotal: 16, total: 16 })
    registrarPago.mockRejectedValue(new ApiError(0, 'Red interrumpida'))
    consultarPago.mockResolvedValue({ ...pagoPendiente, estado: 'APROBADO' })
    abrir()
    llenar()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar registro del pago' }))
    expect(await screen.findByText('El pago está aprobado.')).toBeTruthy()
    expect(consultarPago).toHaveBeenCalledExactlyOnceWith('9')
    expect(registrarPago).toHaveBeenCalledTimes(1)
    expect(crearPedido).toHaveBeenCalledTimes(1)
  })
})
