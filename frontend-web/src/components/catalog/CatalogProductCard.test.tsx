import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CatalogProductCard from './CatalogProductCard'

const addItem = vi.fn()
const navegar = vi.fn()
let totalItems = 0
let sesion: { id: number } | null = { id: 1 }
vi.mock('../../hooks/useCart', () => ({ useCart: () => ({ addItem, totalItems }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: sesion }) }))
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => navegar,
}))

const abrir = (props: Partial<React.ComponentProps<typeof CatalogProductCard>> = {}) =>
  render(
    <MemoryRouter>
      <CatalogProductCard id={7} nombre="Torta de limón" precio={12.5} imagen={null} categoría="Tortas" stock={null} {...props} />
    </MemoryRouter>,
  )

describe('CatalogProductCard', () => {
  beforeEach(() => {
    addItem.mockReset()
    navegar.mockReset()
    totalItems = 0
    sesion = { id: 1 }
  })

  it('muestra nombre, categoría y precio, y enlaza al detalle', () => {
    abrir()
    expect(screen.getByRole('heading', { name: 'Torta de limón' })).toBeTruthy()
    expect(screen.getByText('Tortas')).toBeTruthy()
    expect(screen.getByText(/12/)).toBeTruthy()
    expect(screen.getAllByRole('link').every((a) => a.getAttribute('href') === '/productos/7')).toBe(true)
  })

  it('agrega una unidad al carrito sin navegar, con el id como texto y el stock sin límite si es null', () => {
    abrir({ stock: null })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Torta de limón al carrito' }))
    expect(addItem).toHaveBeenCalledTimes(1)
    const [producto, cantidad] = addItem.mock.calls[0]
    expect(producto).toMatchObject({ id: '7', nombre: 'Torta de limón', precioUnitario: 12.5, categoría: 'Tortas' })
    expect(typeof producto.stock).toBe('number')
    expect(cantidad).toBe(1)
  })

  it('agotado: muestra la insignia y no permite agregar', () => {
    abrir({ stock: 0 })
    expect(screen.getByText('Agotado')).toBeTruthy()
    const boton = screen.getByRole('button', { name: /Agregar/ }) as HTMLButtonElement
    expect(boton.disabled).toBe(true)
    fireEvent.click(boton)
    expect(addItem).not.toHaveBeenCalled()
  })

  it('en productos personalizables ofrece "Ver y personalizar" en vez del botón de carrito', () => {
    abrir({ personalizar: true })
    expect(screen.getByRole('link', { name: 'Ver y personalizar' }).getAttribute('href')).toBe('/productos/7')
    expect(screen.queryByRole('button', { name: /Agregar/ })).toBeNull()
  })

  it('muestra la insignia pedida mientras haya stock', () => {
    abrir({ badge: 'Más pedido' })
    expect(screen.getByText('Más pedido')).toBeTruthy()
  })

  it('sin sesión lleva al ingreso con la página de origen y no agrega', () => {
    sesion = null
    abrir()
    fireEvent.click(screen.getByRole('button', { name: /Agregar/ }))
    expect(addItem).not.toHaveBeenCalled()
    expect(navegar).toHaveBeenCalledWith('/login', { state: { from: '/' } })
  })

  it('con sesión muestra "agregado" solo cuando el carrito crece', () => {
    const vista = abrir()
    fireEvent.click(screen.getByRole('button', { name: /Agregar/ }))
    expect(screen.queryByRole('button', { name: /agregado al carrito/ })).toBeNull()
    totalItems = 1
    vista.rerender(
      <MemoryRouter>
        <CatalogProductCard id={7} nombre="Torta de limón" precio={12.5} imagen={null} categoría="Tortas" stock={null} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('button', { name: 'Torta de limón agregado al carrito' })).toBeTruthy()
  })
})
