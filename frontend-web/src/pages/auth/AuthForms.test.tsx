import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'

const { login, registrar } = vi.hoisted(() => ({ login: vi.fn(), registrar: vi.fn() }))
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ login, registrar }),
}))

beforeEach(() => {
  vi.resetAllMocks()
})

function ingresar(etiqueta: string, valor: string) {
  const campo = screen.getByLabelText(etiqueta)
  fireEvent.change(campo, { target: { value: valor } })
  return campo
}

it('valida el correo sin recortar espacios, corrige al escribir y permite una contraseña corta en login', async () => {
  login.mockRejectedValue(new ApiError(401, 'El correo no existe.'))
  render(<MemoryRouter><LoginPage /></MemoryRouter>)

  const correo = ingresar('Correo electrónico', ' persona@ejemplo.com')
  expect(screen.queryByText('El correo electrónico no debe contener espacios.')).toBeNull()
  fireEvent.blur(correo)
  await screen.findByText('El correo electrónico no debe contener espacios.')
  expect(correo.getAttribute('aria-invalid')).toBe('true')

  ingresar('Correo electrónico', 'Persona@ejemplo.com')
  await waitFor(() => expect(correo.getAttribute('aria-invalid')).toBe('false'))
  ingresar('Contraseña', '123')
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

  await screen.findByText('El correo electrónico o la contraseña no son correctos.')
  expect(screen.queryByText('El correo no existe.')).toBeNull()
  expect(login).toHaveBeenCalledWith('Persona@ejemplo.com', '123')
})

it('valida la confirmación al cambiar la contraseña y lleva el error del servidor al campo', async () => {
  registrar.mockRejectedValue(new ApiError(422, 'Datos incorrectos.', {
    correo: ['El correo electrónico ya está registrado.'],
  }))
  render(<MemoryRouter><RegisterPage /></MemoryRouter>)
  ingresar('Nombre completo', 'Ana Muñoz')
  ingresar('Correo electrónico', 'ana@ejemplo.ec')
  ingresar('Teléfono', '+593987654321')
  ingresar('Contraseña', 'original123')
  const confirmacion = ingresar('Confirmar contraseña', 'original123')
  fireEvent.blur(confirmacion)
  ingresar('Contraseña', 'nueva1234')
  await screen.findByText('Las contraseñas no coinciden.')
  ingresar('Confirmar contraseña', 'nueva1234')

  const enviar = screen.getByRole('button', { name: 'Crear cuenta' })
  fireEvent.click(enviar)
  await screen.findByText('Debes aceptar los términos y condiciones.')
  expect(registrar).not.toHaveBeenCalled()
  expect(screen.getByRole('link', { name: /Leer términos/ }).getAttribute('href')).toBe('/terminos-y-condiciones.html')

  fireEvent.click(screen.getByRole('checkbox', { name: 'Acepto los términos y condiciones.' }))
  fireEvent.click(enviar)
  await screen.findByText('El correo electrónico ya está registrado.')
  expect(screen.getByLabelText('Correo electrónico').getAttribute('aria-invalid')).toBe('true')

  ingresar('Correo electrónico', 'ana+otro@ejemplo.ec')
  await waitFor(() => expect(screen.queryByText('El correo electrónico ya está registrado.')).toBeNull())
})
