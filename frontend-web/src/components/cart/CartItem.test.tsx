import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartProduct } from '../../contexts/CartContext'
import CartItem from './CartItem'

const increaseQuantity = vi.fn()
const decreaseQuantity = vi.fn()
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ increaseQuantity, decreaseQuantity }) }))

function producto(extra: Partial<CartProduct> = {}): CartProduct {
  return {
    id: 'p1',
    nombre: 'Torta de chocolate',
    imagen: '/torta.png',
    precioUnitario: 8,
    cantidad: 2,
    categoría: 'Tortas',
    stock: null,
    ...extra,
  } as CartProduct
}

describe('CartItem', () => {
  beforeEach(() => {
    increaseQuantity.mockReset()
    decreaseQuantity.mockReset()
  })

  it('muestra nombre, cantidad y subtotal (precio por cantidad)', () => {
    render(<CartItem producto={producto()} onEliminar={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Torta de chocolate' })).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getByText(/Subtotal:/).textContent).toContain('16')
  })

  it('aumenta y disminuye la cantidad', () => {
    render(<CartItem producto={producto()} onEliminar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad de Torta de chocolate' }))
    fireEvent.click(screen.getByRole('button', { name: 'Disminuir cantidad de Torta de chocolate' }))
    expect(increaseQuantity).toHaveBeenCalledWith('p1')
    expect(decreaseQuantity).toHaveBeenCalledWith('p1')
  })

  it('con una sola unidad, restar pide confirmar la eliminación en vez de bajar a 0', () => {
    const onEliminar = vi.fn()
    render(<CartItem producto={producto({ cantidad: 1 })} onEliminar={onEliminar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Torta de chocolate del carrito' }))
    expect(onEliminar).toHaveBeenCalledTimes(1)
    expect(decreaseQuantity).not.toHaveBeenCalled()
  })

  it('no deja pasar del stock', () => {
    render(<CartItem producto={producto({ cantidad: 3, stock: 3 })} onEliminar={vi.fn()} />)
    expect((screen.getByRole('button', { name: /Aumentar cantidad/ }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Disponibles: 3')).toBeTruthy()
  })

  it('muestra el diseño elegido con su costo adicional y las indicaciones', () => {
    render(
      <CartItem
        producto={producto({ configuracion: { nombre: 'Corazón', costo_adicional: 2 } as CartProduct['configuracion'], comentario: 'Sin nueces' })}
        onEliminar={vi.fn()}
      />,
    )
    expect(screen.getByText(/Diseño: Corazón/)).toBeTruthy()
    expect(screen.getByText(/Indicaciones: Sin nueces/)).toBeTruthy()
  })

  it('pide eliminar el producto', () => {
    const onEliminar = vi.fn()
    render(<CartItem producto={producto()} onEliminar={onEliminar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledTimes(1)
  })
})
