import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PAGINAS_INFO } from './contenidoInfo'
import PaginaInfo from './PaginaInfo'

describe('PaginaInfo', () => {
  it.each(Object.keys(PAGINAS_INFO))('muestra el título, la introducción y las secciones de "%s"', (clave) => {
    const datos = PAGINAS_INFO[clave]
    render(
      <MemoryRouter>
        <PaginaInfo clave={clave} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: datos.titulo })).toBeTruthy()
    expect(screen.getByText(datos.intro)).toBeTruthy()
    for (const seccion of datos.secciones) {
      expect(screen.getByRole('heading', { level: 2, name: seccion.titulo })).toBeTruthy()
    }
  })

  it('las cinco páginas del pie existen', () => {
    expect(Object.keys(PAGINAS_INFO).sort()).toEqual(['envios', 'preguntas-frecuentes', 'privacidad', 'terminos'].sort())
  })
})
