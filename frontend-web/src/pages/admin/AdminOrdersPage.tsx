import AdminResourceState from '../../components/admin/AdminResourceState'
import { useAdminQueryFilter } from '../../hooks/useAdminQueryFilter'
import { formatPrice } from '../../utils/formatPrice'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminEmptyState from '../../components/admin/AdminEmptyState'
import AdminSectionHeader from '../../components/admin/AdminSectionHeader'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import AdminTable from '../../components/admin/AdminTable'
import { useAdminResource } from '../../contexts/AdminContext'

const claseInput =
  'rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-800 outline-none focus:border-stone-500'

const formatoEntrega = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'UTC' })

export default function AdminOrdersPage() {
  const recurso = useAdminResource('pedidos')
  const pedidos = recurso.data ?? []

  const [filtroEstado, setFiltroEstado] = useAdminQueryFilter('estado', ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'], 'todos')
  const [busqueda, setBusqueda] = useState('')

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return pedidos.filter((item) => {
      const coincideEstado =
        filtroEstado === 'todos' || item.estado === filtroEstado
      const coincideTexto =
        texto === '' ||
        item.numero.toLowerCase().includes(texto) ||
        item.clienteNombre.toLowerCase().includes(texto)
      return coincideEstado && coincideTexto
    })
  }, [pedidos, filtroEstado, busqueda])

  return (
    <AdminResourceState recurso={recurso} nombre="Pedidos">
    <div className="space-y-6">
      <AdminSectionHeader
        titulo="Pedidos"
        descripcion="Pedidos registrados y su estado de preparación."
      />

      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por número o cliente"
          aria-label="Buscar pedidos"
          className={claseInput}
        />
        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          aria-label="Filtrar por estado"
          className={claseInput}
        >
          <option value="todos">Todos los estados</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="EN_PREPARACION">En preparación</option>
          <option value="LISTO">Listo</option>
          <option value="ENTREGADO">Entregado</option>
          <option value="CANCELADO">Cancelado</option>
        </select>
      </div>

      {filtrados.length === 0 ? (
        <AdminEmptyState
          titulo="Sin pedidos"
          descripcion="No hay pedidos que coincidan con los filtros actuales."
        />
      ) : (
        <AdminTable
          encabezados={[
            'Número',
            'Cliente',
            'Entrega',
            'Subtotal',
            'Total',
            'Estado',
            'Detalle',
          ]}
        >
          {filtrados.map((item) => (
            <tr key={item.id} className="border-b border-stone-100">
              <td className="px-4 py-3 font-medium text-stone-800">{item.numero}</td>
              <td className="px-4 py-3 text-stone-600">{item.clienteNombre}</td>
              <td className="whitespace-nowrap px-4 py-3 text-stone-600">{formatoEntrega.format(new Date(`${item.fecha_entrega}T00:00:00Z`))}</td>
              <td className="px-4 py-3 text-stone-600">
                {formatPrice(item.subtotal)}
              </td>
              <td className="px-4 py-3 text-stone-600">{formatPrice(item.total)}</td>
              <td className="px-4 py-3">
                <AdminStatusBadge estado={item.estado} />
              </td>
              <td className="px-4 py-3">
                <Link
                  to={`/admin/pedidos/${item.id}`}
                  aria-label={`Ver detalle del pedido ${item.numero}`}
                  className="inline-flex min-h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 border-amber-300 text-amber-900 hover:bg-amber-50 focus-visible:ring-amber-400"
                >
                  Ver detalle
                </Link>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}
    </div>
    </AdminResourceState>
  )
}
