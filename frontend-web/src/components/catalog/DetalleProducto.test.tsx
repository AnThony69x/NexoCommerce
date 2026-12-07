import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Migas from '../ui-tienda/Migas'
import ProductGallery from './ProductGallery'
import ProductInfo from './ProductInfo'

afterEach(cleanup)

function info(props: Partial<React.ComponentProps<typeof ProductInfo>> = {}) {
  const onAddToCart = vi.fn()
  render(
    <MemoryRouter>
      <ProductInfo nombre="Torta" categoría="Tortas" precio={10} stock={null} descripción="Rica" onAddToCart={onAddToCart} {...props} />
    </MemoryRouter>,
  )
  return onAddToCart
}

describe('ProductInfo', () => {
  it('muestra nombre, categoría, precio y descripción', () => {
    info()
    expect(screen.getByRole('heading', { level: 1, name: 'Torta' })).toBeTruthy()
    expect(screen.getByText('Tortas')).toBeTruthy()
    // El precio aparece en el panel y en la barra de compra móvil.
    expect(screen.getAllByText('$10.00')).toHaveLength(2)
    expect(screen.getByText('Rica')).toBeTruthy()
  })

  it('el selector de cantidad respeta el mínimo y el stock', () => {
    info({ stock: 3 })
    const campo = screen.getByLabelText('Cantidad') as HTMLInputElement
    const menos = screen.getByRole('button', { name: 'Disminuir cantidad' })
    const mas = screen.getByRole('button', { name: 'Aumentar cantidad' })

    expect(campo.value).toBe('1')
    expect((menos as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(mas)
    fireEvent.click(mas)
    expect(campo.value).toBe('3')
    expect((mas as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Solo 3 disponibles')).toBeTruthy()

    fireEvent.click(menos)
    expect(campo.value).toBe('2')
  })

  it('la barra móvil muestra el total según la cantidad', () => {
    info({ stock: 5 })
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }))
    expect(screen.getByText('$30.00')).toBeTruthy()
  })

  it('agrega la cantidad elegida al carrito', () => {
    const onAddToCart = info({ stock: 5 })
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }))
    // Hay dos botones de compra (escritorio y barra móvil), uno oculto por CSS: cualquiera sirve.
    fireEvent.click(screen.getAllByRole('button', { name: 'Agregar al carrito' })[0])
    expect(onAddToCart).toHaveBeenCalledWith(2)
  })

  it('un producto agotado deshabilita la compra y muestra el aviso', () => {
    info({ stock: 0 })
    expect(screen.getByText('Agotado')).toBeTruthy()
    for (const boton of screen.getAllByRole('button', { name: 'Producto agotado' })) {
      expect((boton as HTMLButtonElement).disabled).toBe(true)
    }
  })

  it('si falta elegir plantilla o diseño, deshabilita la compra y lo explica', () => {
    info({ requiereConfiguracion: true })
    for (const boton of screen.getAllByRole('button', { name: 'Elige una plantilla o sube tu diseño' })) {
      expect((boton as HTMLButtonElement).disabled).toBe(true)
    }
  })

  it('muestra el contenido extra entre la descripción y la compra', () => {
    info({ children: <p>Bloque de personalización</p> })
    expect(screen.getByText('Bloque de personalización')).toBeTruthy()
  })
})

describe('ProductGallery', () => {
  const imagenes = [
    { src: '/a.png', alt: 'Foto A' },
    { src: '/b.png', alt: 'Foto B' },
  ]

  it('cambia la imagen principal al elegir una miniatura', () => {
    render(<ProductGallery images={imagenes} />)
    expect(screen.getAllByAltText('Foto A')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Ver Foto B' }))
    expect(screen.getByAltText('Foto B').getAttribute('src')).toBe('/b.png')
    expect(screen.getByRole('button', { name: 'Ver Foto B' }).getAttribute('aria-current')).toBe('true')
  })

  it('con una sola imagen no muestra miniaturas', () => {
    render(<ProductGallery images={[imagenes[0]]} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('Migas', () => {
  it('enlaza los niveles y marca el último como página actual', () => {
    render(
      <MemoryRouter>
        <Migas items={[{ etiqueta: 'Inicio', to: '/' }, { etiqueta: 'Repostería', to: '/reposteria' }, { etiqueta: 'Torta' }]} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('navigation', { name: 'Migas de pan' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Repostería' }).getAttribute('href')).toBe('/reposteria')
    expect(screen.getByText('Torta').getAttribute('aria-current')).toBe('page')
    expect(screen.queryByRole('link', { name: 'Torta' })).toBeNull()
  })
})
