import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { cambiarPassword } from '../../services/authRepository'
import PerfilPage from './PerfilPage'

const { put } = vi.hoisted(() => ({ put: vi.fn() }))
vi.mock('../../services/api', () => ({ apiClient: { put } }))
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { nombre_completo: 'Cuenta ficticia', role: 'CLIENTE', correo_verificado: true },
    cambiarPassword,
  }),
}))
afterEach(() => {
  cleanup()
  put.mockReset()
})

function enviar(confirmacion: string) {
  render(<MemoryRouter><PerfilPage /></MemoryRouter>)
  fireEvent.change(screen.getByPlaceholderText('Contraseña actual'), { target: { value: 'Anterior-demo' } })
  fireEvent.change(screen.getByPlaceholderText('Mínimo 8 caracteres'), { target: { value: ' Nueva-demo ' } })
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
