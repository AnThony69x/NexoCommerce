import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminLayout from './AdminLayout'

const logout = vi.fn()
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: { nombre_completo: 'Admin Integracion', correo: 'admin@nexo.local', role: 'ADMIN' }, logout }),
}))
vi.mock('../contexts/AdminContext', () => ({
  useAdminResource: () => ({ data: { pedidos_pendientes: 7, pagos_pendientes: 2 } }),
}))

// jsdom no implementa <dialog>: se imita lo mínimo para abrirlo y cerrarlo.
HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', '') }
HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open') }
window.matchMedia ??= ((consulta: string) => ({ matches: false, media: consulta, addEventListener: () => {}, removeEventListener: () => {} })) as never

const abrir = (ruta = '/admin/pedidos') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="pedidos" element={<p>Contenido de pedidos</p>} />
        </Route>
        <Route path="/login" element={<p>Pantalla de ingreso</p>} />
      </Routes>
    </MemoryRouter>,
  )

describe('AdminLayout', () => {
  beforeEach(() => logout.mockReset())

  it('indica que es el panel de administración, la sección actual y los pendientes', () => {
    abrir()
    expect(screen.getAllByText('ADMIN', { exact: false }).length).toBeGreaterThan(0)
    expect(screen.getByText('Contenido de pedidos')).toBeTruthy()
    expect(screen.getAllByText(/7 pendientes/).length).toBeGreaterThan(0)
  })

  it('cerrar sesión pide confirmar y, al confirmar, sale y lleva al ingreso', async () => {
    abrir()
    fireEvent.click(screen.getAllByRole('button', { name: /Cerrar sesión/ })[0])
    expect(await screen.findByText('¿Cerrar sesión?')).toBeTruthy()
    expect(logout).not.toHaveBeenCalled()
    const confirmar = screen.getAllByRole('button', { name: 'Cerrar sesión' }).at(-1)!
    fireEvent.click(confirmar)
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Pantalla de ingreso')).toBeTruthy()
  })

  it('cancelar cierra el cuadro sin salir', async () => {
    abrir()
    fireEvent.click(screen.getAllByRole('button', { name: /Cerrar sesión/ })[0])
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByText('¿Cerrar sesión?')).toBeNull()
    expect(logout).not.toHaveBeenCalled()
  })
})
