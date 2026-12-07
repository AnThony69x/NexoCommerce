import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ProductGallery from './ProductGallery'

const imagenes = [
  { src: '/a.png', alt: 'Torta — imagen 1' },
  { src: '/b.png', alt: 'Torta — imagen 2' },
  { src: '/c.png', alt: 'Torta — imagen 3' },
]

describe('ProductGallery', () => {
  it('con una sola imagen no muestra miniaturas', () => {
    render(<ProductGallery images={[imagenes[0]]} />)
    expect(screen.getByAltText('Torta — imagen 1')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('muestra la primera imagen y cambia al elegir una miniatura', () => {
    render(<ProductGallery images={imagenes} />)
    const principal = () => document.querySelector('img[fetchpriority="high"]') as HTMLImageElement
    expect(principal().getAttribute('alt')).toBe('Torta — imagen 1')
    fireEvent.click(screen.getByRole('button', { name: 'Ver Torta — imagen 3' }))
    expect(principal().getAttribute('alt')).toBe('Torta — imagen 3')
    expect(principal().getAttribute('src')).toBe('/c.png')
  })

  it('marca la miniatura activa con aria-current', () => {
    render(<ProductGallery images={imagenes} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver Torta — imagen 2' }))
    expect(screen.getByRole('button', { name: 'Ver Torta — imagen 2' }).getAttribute('aria-current')).toBe('true')
    expect(screen.getByRole('button', { name: 'Ver Torta — imagen 1' }).getAttribute('aria-current')).toBe('false')
  })
})
