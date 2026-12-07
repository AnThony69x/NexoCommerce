import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { SECCIONES_ADMIN } from '../../data/adminSecciones'
import AdminSectionHeader from './AdminSectionHeader'
import AdminStatCard from './AdminStatCard'

const pedidos = SECCIONES_ADMIN.find((s) => s.href === '/admin/pedidos')!

describe('bloques visuales del admin', () => {
  it('el encabezado toma el icono y el color de la sección según la ruta', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin/pedidos/12']}>
        <AdminSectionHeader titulo="Pedido 12" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Pedido 12' })).toBeTruthy()
    expect(container.querySelector('span[aria-hidden="true"]')?.className).toContain('amber')
  })

  it('fuera de un Router el encabezado se ve neutro, sin icono, y no falla', () => {
    const { container } = render(<AdminSectionHeader titulo="Sin ruta" />)
    expect(container.querySelector('span[aria-hidden="true"]')).toBeNull()
  })

  it('la tarjeta de resumen muestra el icono con su color, y se apaga en cero', () => {
    const { container, rerender } = render(<AdminStatCard etiqueta="Pendientes" valor="7" Icono={pedidos.Icono} tono={pedidos.tono} />)
    expect(container.querySelectorAll('span[aria-hidden="true"]')[1]?.className).toContain('amber')
    expect(screen.getByText('7').className).toContain('amber')
    rerender(<AdminStatCard etiqueta="Pendientes" valor="0" Icono={pedidos.Icono} tono={pedidos.tono} apagado />)
    expect(screen.getByText('0').className).toContain('stone-500')
  })

  it('sin icono ni color la tarjeta se ve como siempre', () => {
    const { container } = render(<AdminStatCard etiqueta="Total" valor="3" />)
    expect(container.querySelectorAll('span[aria-hidden="true"]')).toHaveLength(1)
    expect(screen.getByText('3').className).toContain('stone-900')
  })
})
