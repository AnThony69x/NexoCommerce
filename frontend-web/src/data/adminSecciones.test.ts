import { describe, expect, it } from 'vitest'
import { adminQuickAccess } from './adminQuickAccess'
import { SECCIONES_ADMIN, seccionDeRuta } from './adminSecciones'

describe('adminSecciones', () => {
  it('cada ruta del panel resuelve su sección, y las subrutas la de su padre', () => {
    expect(seccionDeRuta('/admin')?.titulo).toBe('Dashboard')
    expect(seccionDeRuta('/admin/pedidos')?.titulo).toBe('Pedidos')
    expect(seccionDeRuta('/admin/pedidos/12')?.titulo).toBe('Pedidos')
    expect(seccionDeRuta('/admin/pagos/')?.titulo).toBe('Pagos')
    expect(seccionDeRuta('/admin/inexistente')).toBeUndefined()
  })

  it('cada área tiene su color: pedidos ámbar, pagos verde, producción azul', () => {
    expect(seccionDeRuta('/admin/pedidos')?.tono.icono).toContain('amber')
    expect(seccionDeRuta('/admin/pagos')?.tono.icono).toContain('emerald')
    expect(seccionDeRuta('/admin/produccion')?.tono.icono).toContain('sky')
  })

  it('las rutas son únicas y los accesos rápidos son todas menos el Dashboard', () => {
    const rutas = SECCIONES_ADMIN.map((s) => s.href)
    expect(new Set(rutas).size).toBe(rutas.length)
    expect(adminQuickAccess).toHaveLength(SECCIONES_ADMIN.length - 1)
    expect(adminQuickAccess.some((a) => a.href === '/admin')).toBe(false)
  })
})
