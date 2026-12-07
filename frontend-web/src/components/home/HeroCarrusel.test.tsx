import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import HeroCarrusel, { type Diapositiva } from './HeroCarrusel'

const base = (id: number): Diapositiva => ({
  id,
  nombre: `Producto ${id}`,
  precio: 10 + id,
  imagen: `/img/${id}.png`,
  categoria: 'Tortas',
})

function pintar(diapositivas: Diapositiva[]) {
  return render(
    <MemoryRouter>
      <HeroCarrusel diapositivas={diapositivas} />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('HeroCarrusel', () => {
  it('muestra una diapositiva por producto y marca la primera como activa', () => {
    pintar([base(1), base(2), base(3)])
    expect(screen.getByRole('region', { name: 'Productos destacados' })).toBeTruthy()
    expect(document.querySelectorAll('[aria-roledescription="diapositiva"]').length).toBe(3)
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 1/ }).getAttribute('aria-current')).toBe('true')
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 2/ }).getAttribute('aria-current')).toBe('false')
  })

  it('avanza y retrocede con las flechas y da la vuelta al llegar al final', () => {
    pintar([base(1), base(2), base(3)])
    const siguiente = screen.getByRole('button', { name: 'Diapositiva siguiente' })
    const anterior = screen.getByRole('button', { name: 'Diapositiva anterior' })

    fireEvent.click(siguiente)
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 2/ }).getAttribute('aria-current')).toBe('true')

    fireEvent.click(anterior)
    fireEvent.click(anterior)
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 3/ }).getAttribute('aria-current')).toBe('true')
  })

  it('permite ir a una diapositiva con los puntos y con las flechas del teclado', () => {
    pintar([base(1), base(2), base(3)])
    fireEvent.click(screen.getByRole('button', { name: /Ir a la diapositiva 3/ }))
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 3/ }).getAttribute('aria-current')).toBe('true')

    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: /Ir a la diapositiva 1/ }).getAttribute('aria-current')).toBe('true')
  })

  it('con una sola foto no muestra controles', () => {
    pintar([base(1)])
    expect(screen.queryByRole('button', { name: 'Diapositiva siguiente' })).toBeNull()
    expect(document.querySelectorAll('[aria-roledescription="diapositiva"]').length).toBe(1)
  })

  it('las diapositivas no activas quedan ocultas a los lectores de pantalla', () => {
    pintar([base(1), base(2)])
    const grupos = document.querySelectorAll('[aria-roledescription="diapositiva"]')
    expect(grupos[0].getAttribute('aria-hidden')).toBe('false')
    expect(grupos[1].getAttribute('aria-hidden')).toBe('true')
  })
})
