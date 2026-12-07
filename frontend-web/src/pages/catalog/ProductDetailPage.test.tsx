import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { obtenerProducto } from '../../services/productsRepository'
import type { ProductDetalle } from '../../types/product'
import ProductDetailPage from './ProductDetailPage'

vi.mock('../../services/productsRepository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/productsRepository')>()),
  obtenerProducto: vi.fn(),
  listarRelacionados: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ addItem: vi.fn(), error: null }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('../../services/personalizationService', () => ({
  listarPlantillas: vi.fn().mockResolvedValue([]),
  listarDisenos: vi.fn().mockResolvedValue([]),
  crearDisenoPersonalizado: vi.fn(),
}))

const producto = (extra: Partial<ProductDetalle> = {}): ProductDetalle =>
  ({
    id: 7, nombre: 'Torta de limón', descripcion: 'Con merengue', precio: 12.5, activo: true,
    categoria: { id: 1, nombre: 'Tortas' }, tipo: 'TORTA', stock: null,
    imagenes: [{ id: 1, url: '/a.png' }], torta: null, detalle: null, sublimacion: null, ...extra,
  }) as ProductDetalle

const abrir = () =>
  render(
    <MemoryRouter initialEntries={['/productos/7']}>
      <Routes>
        <Route path="/productos/:id" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )

describe('ProductDetailPage', () => {
  beforeEach(() => {
    vi.mocked(obtenerProducto).mockReset()
    document.head.innerHTML = ''
  })

  it('mientras carga muestra un esqueleto accesible', () => {
    vi.mocked(obtenerProducto).mockReturnValue(new Promise(() => {}))
    abrir()
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  })

  it('muestra el producto, las migas de pan y la sección a la que pertenece', async () => {
    vi.mocked(obtenerProducto).mockResolvedValue(producto())
    abrir()
    expect(await screen.findByRole('heading', { level: 1, name: 'Torta de limón' })).toBeTruthy()
    expect(screen.getByText('Con merengue')).toBeTruthy()
    const migas = screen.getByRole('navigation', { name: 'Migas de pan' })
    expect(migas.querySelector('a[href="/"]')).not.toBeNull()
    expect(migas.querySelector('a[href="/reposteria"]')).not.toBeNull()
  })

  it('publica el título y los datos estructurados del producto para buscadores', async () => {
    vi.mocked(obtenerProducto).mockResolvedValue(producto({ stock: 0, detalle: { stock: 0 } as ProductDetalle['detalle'] }))
    abrir()
    await screen.findByRole('heading', { level: 1, name: 'Torta de limón' })
    await waitFor(() => expect(document.title).toBe('Torta de limón · Dulces Aesca'))
    const json = JSON.parse(document.head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}')
    expect(json['@type']).toBe('Product')
    expect(json.offers.price).toBe('12.50')
    expect(json.offers.availability).toBe('https://schema.org/OutOfStock')
  })

  it('si el producto no existe ofrece volver al catálogo', async () => {
    vi.mocked(obtenerProducto).mockResolvedValue(null as unknown as ProductDetalle)
    abrir()
    expect(await screen.findByText('Producto no encontrado')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver el catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('si la carga falla muestra el error con la opción de reintentar', async () => {
    vi.mocked(obtenerProducto).mockRejectedValue(new Error('red caída'))
    abrir()
    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeTruthy()
  })
})
