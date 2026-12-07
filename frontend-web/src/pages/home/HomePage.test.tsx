import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarCategorias } from '../../services/categoriesRepository'
import { listarProductos } from '../../services/productsRepository'
import type { Product } from '../../types/product'
import HomePage from './HomePage'

vi.mock('../../services/categoriesRepository', () => ({ listarCategorias: vi.fn() }))
vi.mock('../../services/productsRepository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/productsRepository')>()),
  listarProductos: vi.fn(),
}))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ addItem: vi.fn(), totalItems: 0 }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))

const producto = (id: number, nombre: string): Product =>
  ({ id, nombre, categoria: { id: 1, nombre: 'Tortas' }, tipo: 'TORTA', precio: 20, activo: true, descripcion: null, imagen: '/f.png', stock: null }) as Product

const abrir = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

describe('HomePage', () => {
  beforeEach(() => {
    vi.mocked(listarCategorias).mockReset().mockResolvedValue([])
    vi.mocked(listarProductos).mockReset().mockResolvedValue([producto(1, 'Torta de limón'), producto(2, 'Torta de fresa')])
  })

  it('muestra el titular de la portada de inmediato, sin esperar a los productos', () => {
    abrir()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Momentos dulces')
    expect(screen.getByRole('link', { name: /Explorar repostería/ }).getAttribute('href')).toBe('/reposteria')
  })

  it('muestra los productos destacados cuando llegan', async () => {
    abrir()
    expect((await screen.findAllByText('Torta de limón')).length).toBeGreaterThan(0)
  })

  it('si no hay productos, la portada y las secciones siguen mostrándose', async () => {
    vi.mocked(listarProductos).mockResolvedValue([])
    abrir()
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
    expect(await screen.findByText(/Pequeños lujos para compartir/)).toBeTruthy()
  })
})
