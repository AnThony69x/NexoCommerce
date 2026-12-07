import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listarCategorias } from '../../services/categoriesRepository'
import { CATEGORIA_SUBLIMACION, listarProductos } from '../../services/productsRepository'
import type { CategoryNode } from '../../types/category'
import type { Product } from '../../types/product'
import SublimationPage from './SublimationPage'

vi.mock('../../services/categoriesRepository', () => ({ listarCategorias: vi.fn() }))
vi.mock('../../services/productsRepository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/productsRepository')>()),
  listarProductos: vi.fn(),
}))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ addItem: vi.fn(), totalItems: 0 }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))

const categoria = (id: number, nombre: string, subcategorias: CategoryNode[] = []): CategoryNode => ({
  id, nombre, subcategorias, activo: true, categoria_padre_id: null, descripcion: null, imagen: null,
})

const producto = (id: number, nombre: string, categoriaId: number): Product =>
  ({
    id, nombre, categoria: { id: categoriaId, nombre: 'Categoría' },
    tipo: 'SUBLIMACION', precio: 9, activo: true, descripcion: null, imagen: null, stock: null,
  }) as Product

describe('Sublimación', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(listarCategorias).mockResolvedValue([
      categoria(1, CATEGORIA_SUBLIMACION, [categoria(2, 'Tazas')]),
      categoria(3, 'Otra'),
    ])
    vi.mocked(listarProductos).mockResolvedValue([
      producto(11, 'Taza negra', 2),
      producto(12, 'Bolsa de tela', 1),
      producto(13, 'Producto ajeno', 3),
    ])
  })

  it('muestra solo los productos de la categoría de sublimación y filtra por subcategoría', async () => {
    render(
      <MemoryRouter>
        <SublimationPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Sublimación' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Taza negra' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Bolsa de tela' })).toBeTruthy()
    expect(screen.queryByText('Producto ajeno')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Tazas' }))
    expect(screen.getByRole('heading', { name: 'Taza negra' })).toBeTruthy()
    expect(screen.queryByText('Bolsa de tela')).toBeNull()
  })
})
