import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ContactoPage from './ContactoPage'

const get = vi.fn()
vi.mock('../../services/api', () => ({ apiClient: { get: (...a: unknown[]) => get(...a) } }))

const abrir = () =>
  render(
    <MemoryRouter>
      <ContactoPage />
    </MemoryRouter>,
  )

describe('ContactoPage', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('muestra solo los datos que la tienda configuró', async () => {
    get.mockResolvedValue({ data: { data: { telefono: '+593991234567', correo: null, direccion: 'Av. Central 123' } } })
    abrir()
    expect(await screen.findByText('+593991234567')).toBeTruthy()
    expect(screen.getByText('Av. Central 123')).toBeTruthy()
    expect(screen.queryByText('Correo:')).toBeNull()
  })

  it('sin datos configurados muestra el aviso, sin inventar contactos', async () => {
    get.mockResolvedValue({ data: { data: { telefono: null, correo: null, direccion: null } } })
    abrir()
    expect(await screen.findByText(/Muy pronto publicaremos/)).toBeTruthy()
  })

  it('si la API falla muestra el mismo aviso y no se rompe', async () => {
    get.mockRejectedValue(new Error('red'))
    abrir()
    expect(await screen.findByText(/Muy pronto publicaremos/)).toBeTruthy()
  })
})
