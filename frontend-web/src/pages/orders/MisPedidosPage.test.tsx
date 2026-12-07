import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarMisPedidos } from '../../services/ordersService'
import MisPedidosPage from './MisPedidosPage'

vi.mock('../../services/ordersService', () => ({ listarMisPedidos: vi.fn() }))

const pedido = (detalles: { cantidad: number }[]) => ({
  id: 9, numero: '#9', estado: 'PENDIENTE', total: 16, fecha_entrega: '2026-12-11', detalles,
})

const abrir = () => render(<MemoryRouter><MisPedidosPage /></MemoryRouter>)

describe('MisPedidosPage', () => {
  beforeEach(() => vi.mocked(listarMisPedidos).mockReset())

  it('si el listado llega sin detalles no muestra «0 artículos» y da la fecha legible', async () => {
    vi.mocked(listarMisPedidos).mockResolvedValue([pedido([])] as never)
    abrir()
    expect(await screen.findByText(/Entrega 11 dic 2026/)).toBeTruthy()
    expect(screen.queryByText(/0 artículos/)).toBeNull()
    expect(screen.queryByText('Artículos')).toBeNull()
  })

  it('con detalles muestra el conteo de artículos', async () => {
    vi.mocked(listarMisPedidos).mockResolvedValue([pedido([{ cantidad: 2 }, { cantidad: 1 }])] as never)
    abrir()
    expect(await screen.findByText(/3 artículos · Entrega/)).toBeTruthy()
    expect(screen.getByText('Artículos')).toBeTruthy()
  })
})
