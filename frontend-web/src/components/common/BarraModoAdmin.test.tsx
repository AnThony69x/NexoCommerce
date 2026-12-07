import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BarraModoAdmin from './BarraModoAdmin'

let usuario: { role: string } | null = null
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: usuario }) }))

const abrir = () => render(<MemoryRouter><BarraModoAdmin /></MemoryRouter>)

describe('BarraModoAdmin', () => {
  beforeEach(() => { usuario = null })

  it('un administrador ve que está en la tienda y puede volver al panel', () => {
    usuario = { role: 'ADMIN' }
    abrir()
    expect(screen.getByRole('region', { name: 'Modo administrador' })).toBeTruthy()
    expect(screen.getByText(/como la ve un cliente/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Volver al panel de administración/ }).getAttribute('href')).toBe('/admin')
  })

  it('un cliente o un visitante no la ven', () => {
    usuario = { role: 'CLIENTE' }
    const { container } = abrir()
    expect(container.firstChild).toBeNull()
    usuario = null
    const { container: otro } = abrir()
    expect(otro.firstChild).toBeNull()
  })
})
