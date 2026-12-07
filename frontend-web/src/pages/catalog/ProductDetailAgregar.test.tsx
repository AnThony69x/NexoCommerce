import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { obtenerProducto } from '../../services/productsRepository'
import type { ProductDetalle } from '../../types/product'
import ProductDetailPage from './ProductDetailPage'

const addItem = vi.fn()
let totalItems = 0
let sesion: { id: number; role: string } | null = null
vi.mock('../../services/productsRepository', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/productsRepository')>()),
  obtenerProducto: vi.fn(),
  listarRelacionados: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ addItem, totalItems, error: null }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: sesion }) }))
vi.mock('../../services/personalizationService', () => ({
  listarPlantillas: vi.fn().mockResolvedValue([]),
  listarDisenos: vi.fn().mockResolvedValue([]),
  crearDisenoPersonalizado: vi.fn(),
}))

const producto = {
  id: 7, nombre: 'Torta de limón', descripcion: 'Con merengue', precio: 12.5, activo: true,
  categoria: { id: 1, nombre: 'Tortas' }, tipo: 'TORTA', stock: null,
  imagenes: [{ id: 1, url: '/a.png' }], torta: null, detalle: null, sublimacion: null,
} as unknown as ProductDetalle

function Login() {
  const { state } = useLocation()
  return <p>Ingreso, vuelve a {(state as { from: string }).from}</p>
}

// jsdom no implementa <dialog>: se imita lo mínimo para abrirlo y cerrarlo.
HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', '') }
HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open') }

const abrir = () =>
  render(
    <MemoryRouter initialEntries={['/productos/7']}>
      <Routes>
        <Route path="/productos/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </MemoryRouter>,
  )

describe('ProductDetailPage: agregar al carrito', () => {
  beforeEach(() => {
    addItem.mockReset()
    sessionStorage.clear()
    sesion = null
    totalItems = 0
    vi.mocked(obtenerProducto).mockResolvedValue(producto)
  })

  it('sin sesión pregunta en un cuadro, no agrega, y desde ahí lleva al ingreso para volver a este producto', async () => {
    abrir()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Agregar al carrito' }))[0])
    expect(await screen.findByText('Inicia sesión para agregar al carrito')).toBeTruthy()
    expect(addItem).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }))
    expect(await screen.findByText('Ingreso, vuelve a /productos/7')).toBeTruthy()
  })

  it('«Seguir viendo» cierra el cuadro sin salir de la página', async () => {
    abrir()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Agregar al carrito' }))[0])
    fireEvent.click(await screen.findByRole('button', { name: 'Seguir viendo' }))
    expect(screen.queryByText('Inicia sesión para agregar al carrito')).toBeNull()
  })

  it('al volver con sesión agrega solo lo que se había elegido, con su cantidad', async () => {
    sesion = { id: 1, role: 'CLIENTE' }
    sessionStorage.setItem('nexocommerce.carritoPendiente.v1', JSON.stringify({ productoId: 7, cantidad: 3, configuracion: {}, en: Date.now() }))
    abrir()
    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(1))
    expect(addItem.mock.calls[0][1]).toBe(3)
    expect(sessionStorage.getItem('nexocommerce.carritoPendiente.v1')).toBeNull()
  })

  it('con sesión agrega el producto', async () => {
    sesion = { id: 1, role: 'CLIENTE' }
    abrir()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Agregar al carrito' }))[0])
    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(1))
    expect(addItem.mock.calls[0][0]).toMatchObject({ id: '7', nombre: 'Torta de limón' })
  })

  it('al crecer el carrito muestra el aviso con Ver carrito y se puede cerrar', async () => {
    sesion = { id: 1, role: 'CLIENTE' }
    const vista = abrir()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Agregar al carrito' }))[0])
    await waitFor(() => expect(addItem).toHaveBeenCalled())
    expect(screen.queryByText(/Agregaste/)).toBeNull()
    totalItems = 1
    vista.rerender(
      <MemoryRouter initialEntries={['/productos/7']}>
        <Routes>
          <Route path="/productos/:id" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Agregaste 1 unidad al carrito')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver carrito' }).getAttribute('href')).toBe('/carrito')
    fireEvent.click(screen.getByRole('button', { name: 'Seguir comprando' }))
    expect(screen.queryByText(/Agregaste/)).toBeNull()
  })
})
