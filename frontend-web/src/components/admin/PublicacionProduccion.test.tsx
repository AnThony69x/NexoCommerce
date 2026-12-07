import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ApiError } from '../../types/api'
import PublicationForm from './PublicationForm'
import ProductionForm from './ProductionForm'

describe('Publicaciones y producción', () => {
  it('guarda una publicación con título y sin datos opcionales', async () => {
    const guardar = vi.fn().mockResolvedValue(undefined)
    render(<PublicationForm productos={[]} categorias={[]} onGuardar={guardar} onCancelar={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/Título/), { target: { value: '  Publicación 2026  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar publicación' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Publicación 2026', descripcion: '' })))
  })

  it('conserva el ID y enfoca el error 422 anidado', async () => {
    const guardar = vi.fn().mockRejectedValue(new ApiError(422, 'mensaje interno', {
      'imagenes.0.multimedia_id': ['mensaje interno'],
    }))
    render(<PublicationForm productos={[]} categorias={[]} onGuardar={guardar} onCancelar={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/Título/), { target: { value: 'Publicación' } })
    const media = screen.getByLabelText('ID de multimedia') as HTMLInputElement
    fireEvent.change(media, { target: { value: '111' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar publicación' }))
    await waitFor(() => expect(document.activeElement).toBe(media))
    expect(media.value).toBe('111')
    expect(media.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText('mensaje interno')).toBeNull()
  })

  it('rechaza capacidad fraccionaria y guarda después de corregirla', async () => {
    const guardar = vi.fn().mockResolvedValue(undefined)
    render(<ProductionForm categorias={[]} onGuardar={guardar} onCancelar={vi.fn()} />)
    const capacidad = screen.getByLabelText(/Capacidad máxima/) as HTMLInputElement
    const boton = screen.getByRole('button', { name: 'Guardar configuración' })
    fireEvent.change(capacidad, { target: { value: '2.5' } })
    fireEvent.click(boton)
    await waitFor(() => expect(document.activeElement).toBe(capacidad))
    expect(capacidad.value).toBe('2.5')
    expect(guardar).not.toHaveBeenCalled()
    fireEvent.change(capacidad, { target: { value: '25' } })
    fireEvent.click(boton)
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ capacidad_maxima: 25 })))
  })
})
