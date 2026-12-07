import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import MiPedidoDetallePage from './MiPedidoDetallePage'
import { obtenerMiPedido } from '../../services/ordersService'
import { consultarPagoPedido } from '../../services/paymentsService'
import { ApiError } from '../../types/api'
import type { AdminOrder } from '../../types/admin'

vi.mock('../../services/ordersService', () => ({ obtenerMiPedido: vi.fn() }))
vi.mock('../../services/paymentsService', async importOriginal => ({
  ...await importOriginal<typeof import('../../services/paymentsService')>(),
  consultarPagoPedido: vi.fn(),
}))

const pedido: AdminOrder = {
  id: '7', numero: '#7', estado: 'PENDIENTE', detalles: [], subtotal: 25, total: 25,
  clienteNombre: 'Cliente ficticio', clienteCorreo: '', clienteTelefono: '', fecha_entrega: '2026-12-15',
}
const pago = { id: 4, pedido_id: 7, metodo: 'TRANSFERENCIA', comprobante: { comentario_revision: '<b>Importe ilegible</b>' } } as const

function abrir() {
  return render(<MemoryRouter initialEntries={['/pedidos/7']}><Routes>
    <Route path="/pedidos/:id" element={<MiPedidoDetallePage />} />
  </Routes></MemoryRouter>)
}

afterEach(() => { cleanup(); vi.resetAllMocks() })

it('muestra el comentario del rechazo como texto y permite reintentar', async () => {
  vi.mocked(obtenerMiPedido).mockResolvedValue(pedido)
  vi.mocked(consultarPagoPedido).mockResolvedValue({ ...pago, estado: 'RECHAZADO' })
  const { container } = abrir()
  expect(await screen.findByText('Motivo del rechazo: <b>Importe ilegible</b>')).toBeTruthy()
  expect(container.querySelector('b')).toBeNull()
  expect(screen.getByRole('button', { name: 'Registrar pago' })).toBeTruthy()
})

it('oculta motivo y formulario con un pago aprobado', async () => {
  vi.mocked(obtenerMiPedido).mockResolvedValue(pedido)
  vi.mocked(consultarPagoPedido).mockResolvedValue({ ...pago, estado: 'APROBADO' })
  abrir()
  expect(await screen.findByText('Estado del pago: APROBADO.')).toBeTruthy()
  expect(screen.queryByText(/Motivo del rechazo/)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Registrar pago' })).toBeNull()
})

it('no consulta ni ofrece pago para un pedido ajeno', async () => {
  vi.mocked(obtenerMiPedido).mockRejectedValue(new ApiError(403, 'Texto interno', undefined, 'PED_AJENO'))
  abrir()
  expect(await screen.findByText('No encontramos ese pedido.')).toBeTruthy()
  expect(consultarPagoPedido).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: 'Registrar pago' })).toBeNull()
})
