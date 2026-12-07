import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarMisPedidos } from '../../services/ordersService'
import type { AdminOrder } from '../../types/admin'
import MisPedidosPage from './MisPedidosPage'

vi.mock('../../services/ordersService', () => ({ listarMisPedidos: vi.fn() }))

function pedido(id: string, cantidades: number[]): AdminOrder {
  return {
    id, numero: `#${id}`, estado: 'PENDIENTE', total: 16, subtotal: 16, fecha_entrega: '2026-12-11',
    clienteNombre: '', clienteCorreo: '', clienteTelefono: '',
    detalles: cantidades.map((cantidad, indice) => ({
      id: String(indice), cantidad, productoNombre: 'Producto de prueba', precio_unitario: 1, subtotal: cantidad,
    })),
  }
}

const abrir = () => render(<MemoryRouter><MisPedidosPage /></MemoryRouter>)

describe('MisPedidosPage', () => {
  beforeEach(() => vi.mocked(listarMisPedidos).mockReset())

  it('sin detalles presenta la fecha legible y omite el conteo', async () => {
    vi.mocked(listarMisPedidos).mockResolvedValue([pedido('9', [])])
    abrir()
    expect(await screen.findByText(/Entrega 11 dic 2026/)).toBeTruthy()
    expect(screen.queryByText(/artículos/i)).toBeNull()
  })

  it('con detalles completos muestra el conteo de artículos', async () => {
    vi.mocked(listarMisPedidos).mockResolvedValue([pedido('9', [2, 1])])
    abrir()
    expect(await screen.findByText(/3 artículos · Entrega/)).toBeTruthy()
    expect(screen.getByText('Artículos')).toBeTruthy()
  })

  it('omite el total parcial cuando un pedido no incluye detalles', async () => {
    vi.mocked(listarMisPedidos).mockResolvedValue([pedido('9', [2, 1]), pedido('10', [])])
    abrir()
    expect(await screen.findByText(/3 artículos · Entrega/)).toBeTruthy()
    expect(screen.queryByText('Artículos')).toBeNull()
  })
})
