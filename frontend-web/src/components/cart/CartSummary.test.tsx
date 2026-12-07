import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import CartSummary from './CartSummary'

let autenticado = true
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: autenticado }) }))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ items: [{ id: '1' }], subtotal: 16, total: 18 }) }))

const abrir = () =>
  render(
    <MemoryRouter>
      <CartSummary />
    </MemoryRouter>,
  )

describe('CartSummary', () => {
  it('muestra subtotal, envío (total menos subtotal) y total', () => {
    abrir()
    expect(screen.getByText('Subtotal').nextSibling?.textContent).toContain('16')
    expect(screen.getByText('Envío').nextSibling?.textContent).toContain('2')
    expect(screen.getByText('Total').nextSibling?.textContent).toContain('18')
  })

  it('con sesión va directo al checkout', () => {
    autenticado = true
    abrir()
    expect(screen.getByRole('link', { name: /Ir al checkout/ }).getAttribute('href')).toBe('/checkout')
  })

  it('sin sesión manda a iniciar sesión', () => {
    autenticado = false
    abrir()
    expect(screen.getByRole('link', { name: /Ir al checkout/ }).getAttribute('href')).toBe('/login')
    autenticado = true
  })
})
