import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CatalogSearch from './CatalogSearch'

describe('CatalogSearch', () => {
  it('muestra el término y avisa de cada cambio', () => {
    const alCambiar = vi.fn()
    render(<CatalogSearch searchTerm="torta" onSearchChange={alCambiar} />)
    const campo = screen.getByLabelText('Buscar en la tienda') as HTMLInputElement
    expect(campo.value).toBe('torta')
    fireEvent.change(campo, { target: { value: 'torta de limón' } })
    expect(alCambiar).toHaveBeenCalledWith('torta de limón')
  })

  it('limita la longitud del texto de búsqueda', () => {
    render(<CatalogSearch searchTerm="" onSearchChange={vi.fn()} />)
    expect((screen.getByLabelText('Buscar en la tienda') as HTMLInputElement).maxLength).toBe(100)
  })
})
