import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'

const registrar = vi.fn()
const login = vi.fn()

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ registrar, login }) }))

const abrir = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)
const escribir = (id: string, valor: string) =>
  fireEvent.change(document.getElementById(id) as HTMLInputElement, { target: { value: valor } })
const valor = (id: string) => (document.getElementById(id) as HTMLInputElement).value

describe('Registro: entrada filtrada', () => {
  beforeEach(() => {
    registrar.mockReset()
    login.mockReset()
  })

  it('no deja escribir números en el nombre, símbolos en el correo ni letras en el teléfono', () => {
    abrir(<RegisterPage />)
    escribir('register-fullname', '3434')
    escribir('register-email', "asdfasdfaerewr;';'.';.")
    escribir('register-phone', 'dsfasdf')
    expect(valor('register-fullname')).toBe('')
    expect(valor('register-email')).toBe('asdfasdfaerewr.')
    expect(valor('register-phone')).toBe('')
  })

  it('el teléfono muestra el prefijo +593 y no admite el 0 inicial', () => {
    abrir(<RegisterPage />)
    expect(screen.getByText('+593')).toBeTruthy()
    escribir('register-phone', '0991234567')
    expect(valor('register-phone')).toBe('991234567')
  })

  it('"términos y condiciones" enlaza a /terminos en una pestaña nueva', () => {
    abrir(<RegisterPage />)
    const enlace = screen.getByRole('link', { name: 'términos y condiciones' })
    expect(enlace.getAttribute('href')).toBe('/terminos')
    expect(enlace.getAttribute('target')).toBe('_blank')
    expect(enlace.getAttribute('rel')).toContain('noopener')
  })

  it('envía el teléfono como +593 más los 9 dígitos', async () => {
    registrar.mockResolvedValue(undefined)
    abrir(<RegisterPage />)
    escribir('register-fullname', 'Ana Pérez')
    escribir('register-email', 'Ana@Correo.com')
    escribir('register-phone', '0991234567')
    escribir('register-password', 'clave-segura-1')
    escribir('register-confirm-password', 'clave-segura-1')
    fireEvent.click(document.getElementById('register-terms') as HTMLElement)
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1))
    expect(registrar.mock.calls[0][0]).toMatchObject({
      nombre_completo: 'Ana Pérez',
      correo: 'ana@correo.com',
      telefono: '+593991234567',
    })
  })

  it('con el teléfono incompleto no envía y explica el formato', async () => {
    abrir(<RegisterPage />)
    escribir('register-fullname', 'Ana Pérez')
    escribir('register-email', 'ana@correo.com')
    escribir('register-phone', '99123')
    escribir('register-password', 'clave-segura-1')
    escribir('register-confirm-password', 'clave-segura-1')
    fireEvent.click(document.getElementById('register-terms') as HTMLElement)
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(await screen.findByText(/9 dígitos que empiecen con 9/)).toBeTruthy()
    expect(registrar).not.toHaveBeenCalled()
  })
})

describe('Login: entrada filtrada', () => {
  it('pasa el correo a minúsculas y quita espacios, sin quitar símbolos válidos de cuentas existentes', () => {
    abrir(<LoginPage />)
    escribir('login-email', " O'Brien+Ventas_1!@Correo.COM ")
    expect(valor('login-email')).toBe("o'brien+ventas_1!@correo.com")
  })
})
