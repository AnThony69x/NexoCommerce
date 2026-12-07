import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProductGrid from './ProductGrid'

afterEach(cleanup)

function pintar(onLimpiarFiltros?: () => void) {
  render(
    <MemoryRouter>
      <ProductGrid productos={[]} badgeDestacado={false} onLimpiarFiltros={onLimpiarFiltros} />
    </MemoryRouter>,
  )
}

describe('ProductGrid sin resultados', () => {
  it('muestra un estado vacío claro', () => {
    pintar()
    expect(screen.getByRole('heading', { name: 'No encontramos productos' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Quitar filtros' })).toBeNull()
  })

  it('ofrece quitar los filtros cuando hay filtros activos', () => {
    const limpiar = vi.fn()
    pintar(limpiar)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }))
    expect(limpiar).toHaveBeenCalledTimes(1)
  })
})
