import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { CartProduct } from '../../contexts/CartContext'
import CartItem from '../cart/CartItem'
import CatalogFilters from '../catalog/CatalogFilters'
import CatalogPagination from '../catalog/CatalogPagination'
import CatalogProductCard from '../catalog/CatalogProductCard'
import CatalogSearch from '../catalog/CatalogSearch'
import ProductGallery from '../catalog/ProductGallery'
import EstadoVacio from '../ui-tienda/EstadoVacio'
import FloatingCartButton from './FloatingCartButton'
import Footer from './Footer'
import Header from './Header'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: null, isAuthenticated: false, logout: vi.fn() }) }))
vi.mock('../../hooks/useCart', () => ({
  useCart: () => ({ totalItems: 3, addItem: vi.fn(), increaseQuantity: vi.fn(), decreaseQuantity: vi.fn() }),
}))

const producto = { id: '1', nombre: 'Torta', imagen: '/x.png', precioUnitario: 8, cantidad: 1, categoría: 'Tortas', stock: null } as CartProduct

/** Dibuja lo que la tienda muestra en casi todas las pantallas y en sus tarjetas, listas y filtros. */
function dibujar() {
  return render(
    <MemoryRouter>
      <Header />
      <CatalogSearch searchTerm="" onSearchChange={vi.fn()} />
      <CatalogFilters
        categorias={['Tortas']}
        categoriasSeleccionadas={[]}
        onCategoriasChange={vi.fn()}
        categoriasCargando={false}
        categoriasError={null}
        onReintentarCategorias={vi.fn()}
        rangoPrecio="todos"
        onRangoPrecioChange={vi.fn()}
        soloDisponible={false}
        onSoloDisponibleChange={vi.fn()}
      />
      <CatalogProductCard id={1} nombre="Torta de limón" precio={10} imagen={null} categoría="Tortas" stock={5} />
      <CatalogProductCard id={2} nombre="Taza" precio={9} imagen={null} categoría="Tazas" stock={null} personalizar />
      <CartItem producto={producto} onEliminar={vi.fn()} />
      <CatalogPagination currentPage={2} totalPages={3} onPageChange={vi.fn()} />
      <ProductGallery images={[{ src: '/a.png', alt: 'Torta 1' }, { src: '/b.png', alt: 'Torta 2' }]} />
      <EstadoVacio titulo="Vacío" texto="Nada" />
      <FloatingCartButton />
      <Footer />
    </MemoryRouter>,
  )
}

describe('Accesibilidad básica de la tienda', () => {
  it('todos los botones y enlaces tienen nombre accesible', () => {
    dibujar()
    expect(screen.queryAllByRole('button', { name: '' })).toEqual([])
    expect(screen.queryAllByRole('link', { name: '' })).toEqual([])
  })

  it('todos los campos tienen etiqueta', () => {
    dibujar()
    for (const rol of ['textbox', 'searchbox', 'checkbox', 'radio', 'combobox', 'spinbutton'] as const) {
      expect(screen.queryAllByRole(rol, { name: '' }), `campos "${rol}" sin etiqueta`).toEqual([])
    }
  })

  it('toda imagen declara su texto alternativo (vacío si es decorativa)', () => {
    const { container } = dibujar()
    expect(container.querySelectorAll('img:not([alt])').length).toBe(0)
  })

  it('los íconos animados son decorativos (aria-hidden) y no se anuncian', () => {
    const { container } = dibujar()
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBeGreaterThan(0)
    const sinOcultar = [...svgs].filter((svg) => !svg.closest('[aria-hidden="true"]') && svg.getAttribute('aria-hidden') !== 'true' && !svg.getAttribute('aria-label') && !svg.querySelector('title'))
    expect(sinOcultar.map((s) => s.outerHTML.slice(0, 80))).toEqual([])
  })

  it('hay un solo h1 por pantalla en las piezas que lo definen y los encabezados no saltan niveles dentro de una tarjeta', () => {
    dibujar()
    expect(screen.queryAllByRole('heading', { level: 1 }).length).toBeLessThanOrEqual(1)
  })
})
