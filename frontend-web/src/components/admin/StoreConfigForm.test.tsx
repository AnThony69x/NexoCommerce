import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import StoreConfigForm from './StoreConfigForm'

const inicial = {
  nombre_tienda: 'Tienda ficticia', color_primario: '#991b1b', color_secundario: '#ffffff',
  color_acento: '', color_fondo: '', color_texto: '', direccion: '', correo: '', telefono: '',
  logoUrl: '', faviconUrl: '',
}

describe('Configuración de tienda', () => {
  it('guarda con datos opcionales vacíos y conserva el formato del teléfono', async () => {
    const guardar = vi.fn().mockResolvedValue(undefined)
    render(<StoreConfigForm inicial={inicial} onGuardar={guardar} />)
    fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: ' +1 (212) 555-0123 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledWith({ ...inicial, telefono: '+1 (212) 555-0123' }))
  })

  it('bloquea valores inválidos y enfoca el primero sin alterar el contenido', async () => {
    const guardar = vi.fn()
    render(<StoreConfigForm inicial={inicial} onGuardar={guardar} />)
    const nombre = screen.getByLabelText(/Nombre de tienda/) as HTMLInputElement
    const correo = screen.getByLabelText('Correo')
    fireEvent.change(nombre, { target: { value: 'x'.repeat(151) } })
    fireEvent.change(correo, { target: { value: 'a b@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(document.activeElement).toBe(nombre))
    expect(nombre.value).toHaveLength(151)
    expect(correo.getAttribute('aria-invalid')).toBe('true')
    expect(guardar).not.toHaveBeenCalled()
  })

  it('asocia el 422 a la ruta y conserva los cambios', async () => {
    const guardar = vi.fn().mockRejectedValue(new ApiError(422, 'Texto interno', { logo_url: ['Texto interno'] }))
    render(<StoreConfigForm inicial={inicial} onGuardar={guardar} />)
    const logo = screen.getByLabelText('Ruta multimedia del logo') as HTMLInputElement
    fireEvent.change(logo, { target: { value: 'tienda/ausente.png' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(document.activeElement).toBe(logo))
    expect(logo.value).toBe('tienda/ausente.png')
    expect(logo.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText('Texto interno')).toBeNull()
  })

  it('mantiene el guardado pendiente y anuncia el fallo de red sin repetir la solicitud', async () => {
    let fallar!: (error: ApiError) => void
    const guardar = vi.fn(() => new Promise<void>((_, reject) => { fallar = reject }))
    render(<StoreConfigForm inicial={inicial} onGuardar={guardar} />)
    const nombre = screen.getByLabelText(/Nombre de tienda/) as HTMLInputElement
    fireEvent.change(nombre, { target: { value: 'Otra tienda' } })
    fireEvent.submit(nombre.form!)
    fireEvent.submit(nombre.form!)
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1))
    expect(nombre.form?.getAttribute('aria-busy')).toBe('true')
    fallar(new ApiError(0, 'Texto interno'))
    await screen.findByText(/No pudimos conectar/)
    expect(nombre.value).toBe('Otra tienda')
  })
})
