import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ApiError } from '../../types/api'
import { cambiarPassword } from '../../services/authRepository'
import PerfilPage from './PerfilPage'

const { put, actualizarPerfil } = vi.hoisted(() => ({ put: vi.fn(), actualizarPerfil: vi.fn() }))
vi.mock('../../services/api', () => ({ apiClient: { put } }))
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { nombre_completo: 'Cuenta ficticia', role: 'CLIENTE', correo_verificado: true },
    cambiarPassword,
    actualizarPerfil,
  }),
}))
afterEach(() => {
  cleanup()
  put.mockReset()
  actualizarPerfil.mockReset()
})

function enviar(confirmacion: string, nueva = ' Nueva-demo ') {
  render(<MemoryRouter><PerfilPage /></MemoryRouter>)
  fireEvent.change(screen.getByPlaceholderText('Contraseña actual'), { target: { value: 'Anterior-demo' } })
  fireEvent.change(screen.getByPlaceholderText('Mínimo 8 caracteres'), { target: { value: nueva } })
  fireEvent.change(screen.getByPlaceholderText('Repite la nueva contraseña'), { target: { value: confirmacion } })
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))
}

it('envía la confirmación exacta en el payload y muestra el éxito', async () => {
  put.mockResolvedValue({})
  enviar(' Nueva-demo ')
  await screen.findByText('Tu contraseña se actualizó correctamente.')
  expect(put).toHaveBeenCalledExactlyOnceWith('/usuarios/cambiar-password', {
    password_actual: 'Anterior-demo',
    password_nueva: ' Nueva-demo ',
    password_nueva_confirmation: ' Nueva-demo ',
  })
})

it('no envía confirmaciones diferentes', async () => {
  enviar('Distinta-demo')
  await screen.findByText('Las contraseñas no coinciden.')
  expect(put).not.toHaveBeenCalled()
})

it('muestra un error si falla la solicitud', async () => {
  put.mockRejectedValue(new Error('Fallo simulado'))
  enviar(' Nueva-demo ')
  await screen.findByText('No se pudo cambiar la contraseña.')
})

function editar() {
  render(<MemoryRouter><PerfilPage /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
  return {
    nombre: screen.getByLabelText(/Nombre completo/),
    telefono: screen.getByRole('textbox', { name: 'Teléfono' }),
    guardar: screen.getByRole('button', { name: 'Guardar cambios' }),
  }
}

it.each([['(02) 234-5678', '022345678'], ['+1 212 555 0123', '+12125550123'], ['', null]])(
  'normaliza teléfonos válidos y conserva la opcionalidad (%s)',
  async (entrada, esperado) => {
    actualizarPerfil.mockResolvedValue(undefined)
    const { nombre, telefono, guardar } = editar()
    fireEvent.change(nombre, { target: { value: '  María  Núñez  ' } })
    fireEvent.change(telefono, { target: { value: entrada } })
    fireEvent.click(guardar)
    await screen.findByText('Tus datos quedaron actualizados.')
    expect(actualizarPerfil).toHaveBeenCalledExactlyOnceWith({ nombre_completo: 'María Núñez', telefono: esperado })
  },
)

it('vincula el 422 al campo, conserva su valor y enfoca el control', async () => {
  actualizarPerfil.mockRejectedValue(new ApiError(422, 'x', { telefono: ['Detalle técnico ficticio'] }))
  const { telefono, guardar } = editar()
  fireEvent.change(telefono, { target: { value: '+593991234567' } })
  fireEvent.click(guardar)
  await screen.findByText('El valor ingresado no es válido.')
  expect(telefono.getAttribute('aria-invalid')).toBe('true')
  expect((telefono as HTMLInputElement).value).toBe('+593991234567')
  expect(document.activeElement).toBe(telefono)
})

it('rechaza una contraseña nueva de 73 bytes sin enviar', async () => {
  const nueva = '😀'.repeat(18) + 'a'
  enviar(nueva, nueva)
  await screen.findByText(/72 bytes.*tildes/)
  expect(put).not.toHaveBeenCalled()
})
