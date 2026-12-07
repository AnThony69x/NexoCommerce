import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import Header from './Header'

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, logout: vi.fn() }),
}))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ totalItems: 2 }) }))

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
})
