import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CatalogPagination from './CatalogPagination'

describe('CatalogPagination', () => {
  it('no se muestra con una sola página', () => {
    const { container } = render(<CatalogPagination currentPage={1} totalPages={1} onPageChange={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('marca la página actual y cambia de página', () => {
    const alCambiar = vi.fn()
    render(<CatalogPagination currentPage={2} totalPages={3} onPageChange={alCambiar} />)
    expect(screen.getByRole('button', { name: 'Página 2' }).getAttribute('aria-current')).toBe('page')
    fireEvent.click(screen.getByRole('button', { name: 'Página 3' }))
    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }))
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(alCambiar.mock.calls.map((c) => c[0])).toEqual([3, 1, 3])
  })

  it('en los extremos deshabilita anterior y siguiente', () => {
    const { rerender } = render(<CatalogPagination currentPage={1} totalPages={3} onPageChange={vi.fn()} />)
    expect((screen.getByRole('button', { name: 'Página anterior' }) as HTMLButtonElement).disabled).toBe(true)
    rerender(<CatalogPagination currentPage={3} totalPages={3} onPageChange={vi.fn()} />)
    expect((screen.getByRole('button', { name: 'Página siguiente' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
