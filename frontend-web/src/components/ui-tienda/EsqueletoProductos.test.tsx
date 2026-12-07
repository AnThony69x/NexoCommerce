import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import CargandoPagina from '../common/CargandoPagina'
import EsqueletoSeccionProductos from './EsqueletoProductos'

describe('esqueletos de carga', () => {
  it('la sección reserva la cuadrícula completa y no se anuncia a lectores de pantalla', () => {
    const { container } = render(<EsqueletoSeccionProductos cantidad={4} />)
    expect(container.querySelector('section')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('.grid > div')).toHaveLength(4)
  })

  it('la carga de página se anuncia una sola vez y trae la cuadrícula', () => {
    const { container } = render(<CargandoPagina />)
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.getByText('Cargando…')).toBeTruthy()
    expect(container.querySelectorAll('.grid > div')).toHaveLength(4)
  })
})
