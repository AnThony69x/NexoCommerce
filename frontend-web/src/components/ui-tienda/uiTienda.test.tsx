import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import Boton from './Boton'
import EncabezadoSeccion from './EncabezadoSeccion'
import EstadoVacio from './EstadoVacio'
import Esqueleto from './Esqueleto'
import ImagenSuave from './ImagenSuave'
import Insignia from './Insignia'
import Migas from './Migas'
import TituloPagina from './TituloPagina'

const enRouter = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('Boton', () => {
  it('es un <button> sin `to` y ejecuta onClick', () => {
    const alClic = vi.fn()
    enRouter(<Boton onClick={alClic}>Comprar</Boton>)
    fireEvent.click(screen.getByRole('button', { name: 'Comprar' }))
    expect(alClic).toHaveBeenCalledTimes(1)
  })

  it('con `to` es un enlace', () => {
    enRouter(<Boton to="/catalogo">Ver catálogo</Boton>)
    expect(screen.getByRole('link', { name: 'Ver catálogo' }).getAttribute('href')).toBe('/catalogo')
  })

  it('deshabilitado no ejecuta onClick', () => {
    const alClic = vi.fn()
    enRouter(
      <Boton disabled onClick={alClic}>
        Agotado
      </Boton>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Agotado' }))
    expect(alClic).not.toHaveBeenCalled()
  })
})

describe('Insignia', () => {
  it('muestra el texto con el tono pedido', () => {
    render(<Insignia tono="rosa">Más pedido</Insignia>)
    expect(screen.getByText('Más pedido').className).toContain('bg-rose-brand-dark')
  })
})

describe('EncabezadoSeccion', () => {
  it('muestra etiqueta, título y acción', () => {
    enRouter(<EncabezadoSeccion etiqueta="Favoritos" titulo="Pequeños lujos" accion={<a href="/x">Ver todos</a>} />)
    expect(screen.getByText('Favoritos')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Pequeños lujos' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver todos' })).toBeTruthy()
  })
})

describe('TituloPagina', () => {
  it('es el h1 de la página', () => {
    render(<TituloPagina>Tienda</TituloPagina>)
    expect(screen.getByRole('heading', { level: 1, name: 'Tienda' })).toBeTruthy()
  })
})

describe('EstadoVacio', () => {
  it('muestra título, texto y acciones; el ícono es decorativo', () => {
    render(<EstadoVacio icono={<svg />} titulo="Carrito vacío" texto="Agrega algo" acciones={<button>Ir</button>} />)
    expect(screen.getByRole('heading', { name: 'Carrito vacío' })).toBeTruthy()
    expect(screen.getByText('Agrega algo')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ir' })).toBeTruthy()
    expect(document.querySelector('[aria-hidden="true"] svg')).not.toBeNull()
  })
})

describe('Migas', () => {
  it('enlaza todas menos la última, que es la página actual', () => {
    enRouter(<Migas items={[{ etiqueta: 'Inicio', to: '/' }, { etiqueta: 'Detalles', to: '/detalles' }, { etiqueta: 'Tarjeta' }]} />)
    expect(screen.getByRole('link', { name: 'Inicio' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Detalles' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Tarjeta' })).toBeNull()
    expect(screen.getByText('Tarjeta').getAttribute('aria-current')).toBe('page')
  })
})

describe('Esqueleto', () => {
  it('es decorativo para lectores de pantalla', () => {
    const { container } = render(<Esqueleto className="h-4" />)
    expect((container.firstChild as HTMLElement).getAttribute('aria-hidden')).toBe('true')
  })
})

describe('ImagenSuave', () => {
  it('carga diferida por defecto y quita el esqueleto al cargar', () => {
    const { container } = render(<ImagenSuave src="/a.png" alt="Tarta" />)
    const img = screen.getByAltText('Tarta')
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('decoding')).toBe('async')
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
    fireEvent.load(img)
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()
  })
})
