import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import CatalogProductCard from './CatalogProductCard'


const abrir = (props: Partial<React.ComponentProps<typeof CatalogProductCard>> = {}) =>
  render(
    <MemoryRouter>
      <CatalogProductCard id={7} nombre="Torta de limón" precio={12.5} imagen={null} categoría="Tortas" stock={null} {...props} />
    </MemoryRouter>,
  )

describe('CatalogProductCard', () => {
  it('muestra nombre, categoría y precio, y enlaza al detalle', () => {
    abrir()
    expect(screen.getByRole('heading', { name: 'Torta de limón' })).toBeTruthy()
    expect(screen.getByText('Tortas')).toBeTruthy()
    expect(screen.getByText(/12/)).toBeTruthy()
    expect(screen.getAllByRole('link').every((a) => a.getAttribute('href') === '/productos/7')).toBe(true)
  })

  it('el botón del carrito lleva al detalle del producto, donde se agrega', () => {
    abrir()
    const boton = screen.getByRole('link', { name: 'Ver Torta de limón y agregar al carrito' })
    expect(boton.getAttribute('href')).toBe('/productos/7')
  })

  it('agotado: muestra la insignia', () => {
    abrir({ stock: 0 })
    expect(screen.getByText('Agotado')).toBeTruthy()
    expect((screen.getByRole('button', { name: /Agregar/ }) as HTMLButtonElement).disabled).toBe(true)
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
})
