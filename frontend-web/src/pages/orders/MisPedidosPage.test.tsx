import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { listarMisPedidos } from '../../services/ordersService'
import type { AdminOrder } from '../../types/admin'
import MisPedidosPage from './MisPedidosPage'

vi.mock('../../services/ordersService', () => ({ listarMisPedidos: vi.fn() }))

it('no muestra cero artículos cuando el listado no entrega el detalle', async () => {
  const resumen: AdminOrder = {
    id: '1', numero: '#1', estado: 'PENDIENTE', fecha_entrega: '2027-01-02',
    total: 25, subtotal: 25, clienteNombre: '', clienteCorreo: '', clienteTelefono: '', detalles: [],
  }
  vi.mocked(listarMisPedidos).mockResolvedValue([resumen])
  render(<MemoryRouter><MisPedidosPage /></MemoryRouter>)
  expect(await screen.findByText('#1')).toBeTruthy()
  expect(screen.getByText(/entrega 2027-01-02/)).toBeTruthy()
  expect(screen.queryByText(/artículos/i)).toBeNull()
})
