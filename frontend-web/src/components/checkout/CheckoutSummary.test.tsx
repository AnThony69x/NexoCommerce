import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CheckoutSummary from './CheckoutSummary'

let carrito: { items: Array<Record<string, unknown>>; subtotal: number; total: number }
vi.mock('../../hooks/useCart', () => ({ useCart: () => carrito }))

describe('CheckoutSummary', () => {
  it('lista cada producto con su cantidad y subtotal, y el envío es total menos subtotal', () => {
    carrito = {
      items: [
        { id: '1', nombre: 'Torta de limón', cantidad: 2, precioUnitario: 8 },
        { id: '2', nombre: 'Taza negra', cantidad: 1, precioUnitario: 5 },
      ],
      subtotal: 21,
      total: 23,
    }
    render(<CheckoutSummary />)
    expect(screen.getByText('Torta de limón')).toBeTruthy()
    expect(screen.getByText('Cantidad: 2')).toBeTruthy()
    expect(screen.getByText('$16.00')).toBeTruthy()
    expect(screen.getByText('Costo de envío').nextSibling?.textContent).toBe('$2.00')
    expect(screen.getByText('Total final').nextSibling?.textContent).toBe('$23.00')
  })

  it('sin productos el envío es cero', () => {
    carrito = { items: [], subtotal: 0, total: 5 }
    render(<CheckoutSummary />)
    expect(screen.getByText('Costo de envío').nextSibling?.textContent).toBe('$0.00')
  })
})
