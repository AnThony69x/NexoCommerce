import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import Header from './Header'

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, logout: vi.fn() }),
}))
let total = 2
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ totalItems: total }) }))

describe('Header', () => {
  it('abre y cierra el menú móvil con el botón y con Escape', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    )
    const boton = screen.getByRole('button', { name: 'Abrir menú' })
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).toBeNull()

    fireEvent.click(boton)
    expect(screen.getByRole('navigation', { name: 'Navegación móvil' })).toBeTruthy()
    expect(boton.getAttribute('aria-expanded')).toBe('true')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).toBeNull()
  })

  it('muestra el total del carrito', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    )
    expect(screen.getByLabelText('Carrito, 2 productos')).toBeTruthy()
  })

  it('anuncia a lectores de pantalla cuando el carrito crece, y no al cargar', () => {
    total = 2
    const { rerender } = render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    )
    expect(screen.queryByText(/Producto agregado/)).toBeNull()
    total = 3
    rerender(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    )
    expect(screen.getByText('Producto agregado. Tu carrito tiene 3 productos.')).toBeTruthy()
    total = 2
  })
})
