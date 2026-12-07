import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AdminStatusBadge from './AdminStatusBadge'

describe('AdminStatusBadge', () => {
  it('muestra los estados del servidor en texto legible', () => {
    render(
      <>
        <AdminStatusBadge estado="EN_PREPARACION" />
        <AdminStatusBadge estado="PENDIENTE" />
        <AdminStatusBadge estado="ENTREGADO" />
      </>,
    )
    expect(screen.getByText('En preparación')).toBeTruthy()
    expect(screen.getByText('Pendiente')).toBeTruthy()
    expect(screen.getByText('Entregado')).toBeTruthy()
  })

  it('una etiqueta explícita manda sobre la automática', () => {
    render(<AdminStatusBadge estado="PENDIENTE" etiqueta="Por verificar" />)
    expect(screen.getByText('Por verificar')).toBeTruthy()
  })
})
