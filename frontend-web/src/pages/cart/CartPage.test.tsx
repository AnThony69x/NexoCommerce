import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartProduct } from '../../contexts/CartContext'
import CartPage from './CartPage'

// jsdom no implementa los métodos nativos de <dialog>.
const prototipo = HTMLDialogElement.prototype
const metodos = {
  showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  },
  close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  },
}
const originales = Object.getOwnPropertyDescriptors(prototipo)
beforeAll(() => {
  for (const [nombre, metodo] of Object.entries(metodos)) {
    Object.defineProperty(prototipo, nombre, { configurable: true, value: metodo })
  }
})
afterAll(() => {
  for (const nombre of Object.keys(metodos)) {
    const original = originales[nombre]
    if (original) Object.defineProperty(prototipo, nombre, original)
    else delete (prototipo as unknown as Record<string, unknown>)[nombre]
  }
})

const removeItem = vi.fn()
const clearCart = vi.fn()
const recargar = vi.fn()
let carrito: Record<string, unknown>

const producto = (id: string, nombre: string): CartProduct =>
  ({ id, nombre, imagen: '/x.png', precioUnitario: 8, cantidad: 2, categoría: 'Tortas', stock: null }) as CartProduct

vi.mock('../../hooks/useCart', () => ({ useCart: () => carrito }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }))

const abrir = () =>
  render(
    <MemoryRouter>
      <CartPage />
    </MemoryRouter>,
  )

describe('CartPage', () => {
  beforeEach(() => {
    removeItem.mockReset().mockResolvedValue(null)
    clearCart.mockReset().mockResolvedValue(null)
    recargar.mockReset()
    carrito = {
      items: [producto('1', 'Torta de limón'), producto('2', 'Taza negra')],
      cargando: false,
      error: null,
      subtotal: 32,
      total: 32,
      recargar,
      removeItem,
      clearCart,
      increaseQuantity: vi.fn(),
      decreaseQuantity: vi.fn(),
    }
  })

  it('mientras carga muestra un estado de carga accesible', () => {
    carrito.cargando = true
    carrito.items = []
    abrir()
    expect(screen.getByRole('status').textContent).toContain('Cargando carrito')
  })

  it('al actualizar un producto la lista sigue a la vista y no vuelve el esqueleto', () => {
    carrito.cargando = true
    abrir()
    expect(screen.getByRole('heading', { name: 'Torta de limón' })).toBeTruthy()
    expect(screen.queryByText('Cargando carrito…')).toBeNull()
    expect((screen.getAllByRole('button', { name: /Aumentar cantidad/ })[0] as HTMLButtonElement).disabled).toBe(true)
  })

  it('vacío: explica y ofrece explorar el catálogo', () => {
    carrito.items = []
    abrir()
    expect(screen.getByText('Tu carrito está vacío')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Explorar catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('con productos muestra la lista y el resumen', () => {
    abrir()
    expect(screen.getByRole('heading', { name: 'Torta de limón' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Taza negra' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Resumen del pedido' })).toBeTruthy()
  })

  it('eliminar pide confirmación y solo entonces quita el producto', async () => {
    abrir()
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    expect(removeItem).not.toHaveBeenCalled()
    const confirmar = (await screen.findAllByRole('button', { name: 'Eliminar' })).at(-1) as HTMLElement
    fireEvent.click(confirmar)
    await waitFor(() => expect(removeItem).toHaveBeenCalledWith('1'))
  })

  it('vaciar el carrito pide confirmación', async () => {
    abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }))
    expect(clearCart).not.toHaveBeenCalled()
    const confirmar = (await screen.findAllByRole('button', { name: 'Vaciar carrito' })).at(-1) as HTMLElement
    fireEvent.click(confirmar)
    await waitFor(() => expect(clearCart).toHaveBeenCalledTimes(1))
  })

  it('si falla la carga muestra el error y permite reintentar', () => {
    carrito.error = 'No se pudo cargar el carrito.'
    abrir()
    expect(screen.getByRole('alert').textContent).toContain('No se pudo cargar el carrito.')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(recargar).toHaveBeenCalledTimes(1)
  })
})
