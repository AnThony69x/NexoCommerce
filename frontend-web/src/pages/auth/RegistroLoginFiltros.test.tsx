import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'

const registrar = vi.fn()
const login = vi.fn()

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ registrar, login }) }))

const abrir = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)
const campo = (id: string) => document.getElementById(id) as HTMLInputElement
const valor = (id: string) => campo(id).value
/** Pega o autocompleta un valor completo. */
const pegar = (id: string, texto: string) => fireEvent.change(campo(id), { target: { value: texto } })
/** Teclea un carácter a la vez, como una persona. */
const teclear = (id: string, texto: string) => {
  for (const c of texto) fireEvent.change(campo(id), { target: { value: valor(id) + c } })
}

describe('Registro: escritura filtrada', () => {
  beforeEach(() => {
    registrar.mockReset()
    login.mockReset()
  })

  it('al teclear no entran números en el nombre ni letras en el teléfono', () => {
    abrir(<RegisterPage />)
    teclear('register-fullname', '3434')
    teclear('register-phone', 'dsfasdf')
    expect(valor('register-fullname')).toBe('')
    expect(valor('register-phone')).toBe('')
  })

  it('el correo se conserva carácter por carácter (también el apóstrofo) y se valida, no se filtra', async () => {
    abrir(<RegisterPage />)
    teclear('register-email', "o'brien+x@correo.com")
    expect(valor('register-email')).toBe("o'brien+x@correo.com")
    teclear('register-email', ';')
    expect(valor('register-email')).toBe("o'brien+x@correo.com;")
    fireEvent.blur(campo('register-email'))
    expect(await screen.findByText(/Ingresa un correo válido|no puede contener espacios/)).toBeTruthy()
  })

  it('el teléfono muestra +593, no admite empezar con 0 al teclear y se limita a 9 dígitos', () => {
    abrir(<RegisterPage />)
    expect(screen.getByText('+593')).toBeTruthy()
    teclear('register-phone', '0')
    expect(valor('register-phone')).toBe('')
    teclear('register-phone', '99123456789')
    expect(valor('register-phone')).toBe('991234567')
  })

  it('pegar +593991234567 deja los 9 dígitos completos (no se corta)', () => {
    abrir(<RegisterPage />)
    pegar('register-phone', '+593991234567')
    expect(valor('register-phone')).toBe('991234567')
  })

  it('un correo pegado con símbolos válidos no se altera', () => {
    abrir(<RegisterPage />)
    pegar('register-email', "O'Brien+Ventas@Correo.com")
    expect(valor('register-email')).toBe("O'Brien+Ventas@Correo.com")
  })

  it('"términos y condiciones" enlaza a /terminos en una pestaña nueva', () => {
    abrir(<RegisterPage />)
    const enlace = screen.getByRole('link', { name: 'términos y condiciones' })
    expect(enlace.getAttribute('href')).toBe('/terminos')
    expect(enlace.getAttribute('target')).toBe('_blank')
    expect(enlace.getAttribute('rel')).toContain('noopener')
  })

  it('envía el correo normalizado y el teléfono como +593 más los 9 dígitos', async () => {
    registrar.mockResolvedValue(undefined)
    abrir(<RegisterPage />)
    pegar('register-fullname', 'Ana  Pérez')
    pegar('register-email', "O'Brien+x@Correo.com")
    pegar('register-phone', '0991234567')
    pegar('register-password', 'clave-segura-1')
    pegar('register-confirm-password', 'clave-segura-1')
    fireEvent.click(campo('register-terms'))
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1))
    expect(registrar.mock.calls[0][0]).toMatchObject({
      nombre_completo: 'Ana Pérez',
      correo: "o'brien+x@correo.com",
      telefono: '+593991234567',
    })
  })

  it('un teléfono fijo pegado se conserva y el formulario explica el formato, sin enviar', async () => {
    abrir(<RegisterPage />)
    pegar('register-fullname', 'Ana Pérez')
    pegar('register-email', 'ana@correo.com')
    pegar('register-phone', '042345678')
    pegar('register-password', 'clave-segura-1')
    pegar('register-confirm-password', 'clave-segura-1')
    fireEvent.click(campo('register-terms'))
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(valor('register-phone')).toBe('042345678')
    expect(await screen.findByText(/9 dígitos que empiecen con 9/)).toBeTruthy()
    expect(registrar).not.toHaveBeenCalled()
  })
})

describe('Login: el correo no se filtra', () => {
  it('conserva carácter por carácter lo escrito, incluidos símbolos válidos y espacios, y lo valida', async () => {
    login.mockReset()
    abrir(<LoginPage />)
    teclear('login-email', "O'Brien")
    expect(valor('login-email')).toBe("O'Brien")
    // Un espacio interior pegado (los campos type=email recortan los espacios de los extremos al teclear).
    pegar('login-email', "O'Brien ana@correo.com")
    expect(valor('login-email')).toBe("O'Brien ana@correo.com")
    pegar('login-password', 'cualquiera')
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('El correo no puede contener espacios.')).toBeTruthy()
    expect(login).not.toHaveBeenCalled()
  })

  it('normaliza el correo (minúsculas y sin espacios en los extremos) al enviar', async () => {
    login.mockReset()
    login.mockResolvedValue({ role: 'CLIENTE' })
    abrir(<LoginPage />)
    pegar('login-email', " O'Brien@Correo.COM ")
    pegar('login-password', 'cualquiera')
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    await waitFor(() => expect(login).toHaveBeenCalledWith("o'brien@correo.com", 'cualquiera'))
  })
})
