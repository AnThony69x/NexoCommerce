import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CatalogFilters from './CatalogFilters'

const base = {
  categorias: ['Tortas', 'Tazas'],
  categoriasSeleccionadas: [] as string[],
  onCategoriasChange: vi.fn(),
  categoriasCargando: false,
  categoriasError: null as string | null,
  onReintentarCategorias: vi.fn(),
  rangoPrecio: 'todos' as const,
  onRangoPrecioChange: vi.fn(),
  soloDisponible: false,
  onSoloDisponibleChange: vi.fn(),
}

describe('CatalogFilters', () => {
  it('marca y desmarca categorías', () => {
    const alCambiar = vi.fn()
    const { rerender } = render(<CatalogFilters {...base} onCategoriasChange={alCambiar} />)
    fireEvent.click(screen.getByLabelText('Tortas'))
    expect(alCambiar).toHaveBeenLastCalledWith(['Tortas'])
    rerender(<CatalogFilters {...base} categoriasSeleccionadas={['Tortas', 'Tazas']} onCategoriasChange={alCambiar} />)
    fireEvent.click(screen.getByLabelText('Tortas'))
    expect(alCambiar).toHaveBeenLastCalledWith(['Tazas'])
  })

  it('cambia el rango de precio y el filtro de disponibles', () => {
    const precio = vi.fn()
    const disponible = vi.fn()
    render(<CatalogFilters {...base} onRangoPrecioChange={precio} onSoloDisponibleChange={disponible} />)
    fireEvent.click(screen.getByLabelText('Menos de $20'))
    expect(precio).toHaveBeenCalledWith('menos-20')
    fireEvent.click(screen.getByLabelText(/Disponible/i))
    expect(disponible).toHaveBeenCalledWith(true)
  })

  it('mientras cargan las categorías avisa a lectores de pantalla y si fallan ofrece reintentar', () => {
    const reintentar = vi.fn()
    const { rerender } = render(<CatalogFilters {...base} categoriasCargando />)
    expect(screen.getByText('Cargando categorías…')).toBeTruthy()
    rerender(<CatalogFilters {...base} categoriasError="No se pudieron cargar" onReintentarCategorias={reintentar} />)
    expect(screen.getByRole('alert').textContent).toContain('No se pudieron cargar')
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }))
    expect(reintentar).toHaveBeenCalledTimes(1)
  })
})
