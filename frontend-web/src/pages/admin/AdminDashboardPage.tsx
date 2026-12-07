import { useContext } from 'react'
import { Link } from 'react-router-dom'
import AdminStatCard from '../../components/admin/AdminStatCard'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import AdminTable from '../../components/admin/AdminTable'
import AdminResourceState from '../../components/admin/AdminResourceState'
import { ArrowRightIcon } from '../../components/icons/arrow-right'
import { BellIcon } from '../../components/icons/bell'
import { BoxIcon } from '../../components/icons/box'
import { RefreshCWIcon } from '../../components/icons/refresh-cw'
import { TruckIcon } from '../../components/icons/truck'
import { UsersIcon } from '../../components/icons/users'
import IconoAnimado from '../../components/ui-tienda/IconoAnimado'
import { SECCIONES_ADMIN, type SeccionAdmin } from '../../data/adminSecciones'
import { AuthContext } from '../../contexts/AuthContext'
import { useAdminResource } from '../../contexts/AdminContext'
import { formatPrice } from '../../utils/formatPrice'

const inventario = '/admin/productos?stock=bajo'
const tarjeta = 'rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5'
const vinculo = 'rounded font-medium text-stone-800 focus-visible:outline-2 focus-visible:outline-rose-800 underline underline-offset-4 hover:text-rose-800'
const estados = {
  PENDIENTE: 'Pendiente', EN_PREPARACION: 'En preparación', LISTO: 'Listo',
  ENTREGADO: 'Entregado', CANCELADO: 'Cancelado',
}
const fecha = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'UTC' })
const hoy = new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })

const seccion = (href: string): SeccionAdmin => SECCIONES_ADMIN.find((s) => s.href === href)!
const sPedidos = seccion('/admin/pedidos')
const sPagos = seccion('/admin/pagos')
const sProductos = seccion('/admin/productos')

/** Cuadrito con el icono del área (mismo color en el menú, el encabezado y las tarjetas). */
function Icono({ s, tamano = 20, caja = 'h-9 w-9' }: { s: SeccionAdmin; tamano?: number; caja?: string }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-xl ${caja} ${s.tono.icono}`}>
      <IconoAnimado Icono={s.Icono} size={tamano} />
    </span>
  )
}

export default function AdminDashboardPage() {
  const recurso = useAdminResource('dashboard')
  const { data: dashboard, loading, recargar } = recurso
  const usuario = useContext(AuthContext)?.user
  const nombre = usuario?.nombre_completo?.split(' ')[0]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-rose-100 bg-gradient-to-r from-rose-50 to-amber-50 px-4 py-6 sm:px-7">
        <div>
          <h1 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
            {nombre ? `Hola, ${nombre}` : 'Resumen de la tienda'}
          </h1>
          <p className="mt-1 text-sm text-stone-600 first-letter:uppercase">{hoy.format(new Date())} · así va la tienda hoy</p>
        </div>
        <button type="button" disabled={loading} onClick={recargar}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-900 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-rose-800 disabled:opacity-60">
          <IconoAnimado Icono={RefreshCWIcon} size={16} continuo={false} />
          {loading ? 'Actualizando…' : 'Actualizar'}
        </button>
      </header>

      <AdminResourceState recurso={recurso} nombre="Resumen operativo">
      {dashboard && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {([
              ['Pedidos pendientes', dashboard.pedidos_pendientes, '/admin/pedidos?estado=PENDIENTE', sPedidos.Icono, sPedidos.tono],
              ['Listos para entregar', dashboard.pedidos_listos, '/admin/pedidos?estado=LISTO', TruckIcon, SECCIONES_ADMIN.find((s) => s.href === '/admin/produccion')!.tono],
              ['Pagos por verificar', dashboard.pagos_pendientes, '/admin/pagos?estado=PENDIENTE', sPagos.Icono, sPagos.tono],
              ['Productos con stock bajo', dashboard.total_productos_stock_bajo, inventario, sProductos.Icono, sProductos.tono],
            ] as const).map(([etiqueta, valor, href, Icono, tono]) => (
              <Link key={href} to={href} className="rounded-2xl transition-shadow motion-reduce:transition-none hover:shadow-md focus-visible:outline-2 focus-visible:outline-rose-700">
                <AdminStatCard etiqueta={etiqueta} valor={String(valor)} Icono={Icono} tono={tono} apagado={valor === 0} />
              </Link>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-lg font-semibold text-stone-900"><Icono s={sPedidos} />Pedidos recientes</h2>
                <Link className={`${vinculo} text-sm`} to="/admin/pedidos">Ver todos</Link>
              </div>
              {dashboard.pedidos_recientes.length === 0 ? (
                <p className={tarjeta}>Aún no hay pedidos registrados.</p>
              ) : (
                <AdminTable encabezados={['Pedido', 'Cliente', 'Entrega', 'Total', 'Estado']}>
                  {dashboard.pedidos_recientes.map((item) => (
                    <tr key={item.id} className="border-b border-stone-100">
                      <td className="whitespace-nowrap px-4 py-3"><Link className={vinculo} to={`/admin/pedidos/${item.id}`}>PED-{item.id.padStart(5, '0')}</Link></td>
                      <td className="px-4 py-3">{item.cliente}</td>
                      <td className="whitespace-nowrap px-4 py-3">{item.fechaEntrega ? fecha.format(new Date(`${item.fechaEntrega}T00:00:00Z`)) : '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatPrice(item.total)}</td>
                      <td className="whitespace-nowrap px-4 py-3"><AdminStatusBadge estado={item.estado} etiqueta={estados[item.estado]} /></td>
                    </tr>
                  ))}
                </AdminTable>
              )}
            </section>

            <section className={tarjeta}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-lg font-semibold text-stone-900">
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700"><IconoAnimado Icono={BellIcon} size={20} /></span>
                  Alertas de inventario
                </h2>
                <Link className={`${vinculo} text-sm`} to={inventario}>Ver inventario</Link>
              </div>
              {dashboard.productos_stock_bajo.length === 0 ? (
                <p className="mt-3 text-sm text-stone-600">Sin alertas de stock.</p>
              ) : (
                <ul className="mt-3 divide-y divide-stone-100 text-sm">
                  {dashboard.productos_stock_bajo.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="flex min-w-0 items-center gap-2"><span aria-hidden="true" className="text-stone-500"><BoxIcon size={16} /></span><span className="min-w-0 wrap-anywhere">{item.nombre}</span></span>
                      <AdminStatusBadge estado={item.stock === 0 ? 'RECHAZADO' : 'PENDIENTE'}
                        etiqueta={item.stock === 0 ? 'Agotado' : `Stock bajo · ${item.stock}`} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <p className="flex flex-wrap gap-2 text-sm text-stone-700">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-stone-200">
              <span aria-hidden="true" className="text-rose-700"><BoxIcon size={16} /></span>{dashboard.productos_activos} productos activos
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm ring-1 ring-stone-200">
              <span aria-hidden="true" className="text-stone-600"><UsersIcon size={16} /></span>{dashboard.usuarios_registrados} usuarios registrados
            </span>
          </p>
        </>
      )}

      </AdminResourceState>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Accesos rápidos</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SECCIONES_ADMIN.filter((acceso) => acceso.href !== '/admin').map((acceso) => (
            <Link key={acceso.href} to={acceso.href} className={`${tarjeta} group flex items-center gap-3 !py-3 transition-colors motion-reduce:transition-none ${acceso.tono.borde} focus-visible:outline-2 focus-visible:outline-rose-800`}>
              <Icono s={acceso} tamano={22} caja="h-11 w-11" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-stone-800">{acceso.titulo}</span>
                <span className="block text-xs text-stone-600">{acceso.descripcion}</span>
              </span>
              <span aria-hidden="true" className="text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-700 motion-reduce:transition-none"><ArrowRightIcon size={18} /></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
