import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import AdminUsersPage from './AdminUsersPage'

// jsdom does not implement the native dialog methods.
const prototipo = HTMLDialogElement.prototype
const metodos = {
  showModal(this: HTMLDialogElement) { this.setAttribute('open', '') },
  close(this: HTMLDialogElement) { this.removeAttribute('open') },
}
const originales = Object.getOwnPropertyDescriptors(prototipo)
beforeAll(() => {
  for (const [nombre, metodo] of Object.entries(metodos)) {
    Object.defineProperty(prototipo, nombre, { configurable: true, value: metodo })
  }
})
afterAll(() => {
  for (const nombre of Object.keys(metodos)) {
    if (originales[nombre]) Object.defineProperty(prototipo, nombre, originales[nombre])
    else Reflect.deleteProperty(prototipo, nombre)
  }
})

const { alternar } = vi.hoisted(() => ({ alternar: vi.fn() }))
const usuarios = [
  { id: '1', nombre_completo: 'Admin ficticio', correo: 'admin@example.com', telefono: '', rol: 'ADMIN', activo: true },
  { id: '2', nombre_completo: 'Cliente ficticio', correo: 'cliente@example.com', telefono: '', rol: 'CLIENTE', activo: true },
]
vi.mock('../../contexts/AdminContext', () => ({
  useAdmin: () => ({ alternarUsuario: alternar }),
  useAdminResource: () => ({ data: usuarios, estado: 'exito' }),
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 1 } }) }))

it('impide desactivar la cuenta propia y muestra un fallo de red seguro al cambiar otra cuenta', async () => {
  alternar.mockRejectedValue(new ApiError(0, 'Detalle interno'))
  render(<AdminUsersPage />)
  const propia = screen.getByRole('row', { name: /Admin ficticio/ })
  expect((within(propia).getByRole('button', { name: 'Desactivar' }) as HTMLButtonElement).disabled).toBe(true)
  const otra = screen.getByRole('row', { name: /Cliente ficticio/ })
  fireEvent.click(within(otra).getByRole('button', { name: 'Desactivar' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desactivar' }))
  await screen.findByText(/No pudimos conectar/)
  expect(alternar).toHaveBeenCalledExactlyOnceWith('2')
  expect(screen.queryByText('Detalle interno')).toBeNull()
})
