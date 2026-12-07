import { mensajeDeError } from '../../utils/validaciones'
import AdminResourceState from '../../components/admin/AdminResourceState'
import AdminDialog from '../../components/admin/AdminDialog'
import { useMemo, useState } from 'react'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal'
import AdminEmptyState from '../../components/admin/AdminEmptyState'
import AdminFeedback from '../../components/admin/AdminFeedback'
import AdminSectionHeader from '../../components/admin/AdminSectionHeader'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import AdminTable from '../../components/admin/AdminTable'
import { useAdmin, useAdminResource } from '../../contexts/AdminContext'
import { useAuth } from '../../hooks/useAuth'
import type { AdminFeedbackMessage, AdminUser } from '../../types/admin'

const claseInput =
  'rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-800 max-w-full focus-visible:ring-2 focus-visible:ring-stone-600'

export default function AdminUsersPage() {
  const recurso = useAdminResource('usuarios')
  const { alternarUsuario } = useAdmin()
  const { user } = useAuth()
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('todos')
  const [detalle, setDetalle] = useState<AdminUser | undefined>(undefined)
  const [confirmando, setConfirmando] = useState<AdminUser | undefined>(undefined)
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return (recurso.data ?? []).filter((item) => {
      const coincideTexto =
        texto === '' ||
        item.nombre_completo.toLowerCase().includes(texto) ||
        item.correo.toLowerCase().includes(texto)
      const coincideRol = filtroRol === 'todos' || item.rol === filtroRol
      return coincideTexto && coincideRol
    })
  }, [recurso.data, busqueda, filtroRol])

  async function confirmarCambio(item: AdminUser) {
    setMensaje(null)
    try {
      const ok = await alternarUsuario(item.id)
      if (!ok) {
        setConfirmando(undefined)
        setMensaje({ tipo: 'error', texto: 'La cuenta ya no está disponible para esta acción.' })
        return
      }
      setConfirmando(undefined)
      setMensaje({ tipo: 'exito', texto: `Usuario ${item.activo ? 'desactivado' : 'activado'}.` })
    } catch (error) {
      throw new Error(mensajeDeError(error, 'No se pudo cambiar el estado del usuario.'), { cause: error })
    }
  }

  return (
    <AdminResourceState recurso={recurso} nombre="Usuarios">
    <div className="space-y-6">
      <AdminSectionHeader
        titulo="Usuarios"
        descripcion="Administración de cuentas y estado de usuarios."
      />

      <AdminFeedback mensaje={mensaje} />

      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o correo"
          aria-label="Buscar usuarios"
          className={claseInput}
        />
        <select
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
          aria-label="Filtrar por rol"
          className={claseInput}
        >
          <option value="todos">Todos los roles</option>
          <option value="ADMIN">ADMIN</option>
          <option value="CLIENTE">CLIENTE</option>
        </select>
      </div>

      {filtrados.length === 0 ? (
        <AdminEmptyState
          titulo="Sin usuarios"
          descripcion="No hay usuarios que coincidan con los filtros actuales."
        />
      ) : (
        <AdminTable
          encabezados={[
            'Nombre',
            'Correo',
            'Teléfono',
            'Rol',
            'Verificado',
            'Estado',
            'Acciones',
          ]}
        >
          {filtrados.map((item) => (
            <tr key={item.id} className="border-b border-stone-100">
              <td className="px-4 py-3 font-medium text-stone-800">
                {item.nombre_completo}
              </td>
              <td className="px-4 py-3 text-stone-600">{item.correo}</td>
              <td className="px-4 py-3 text-stone-600">{item.telefono}</td>
              <td className="px-4 py-3">
                <AdminStatusBadge estado={item.rol} />
              </td>
              <td className="px-4 py-3 text-stone-600">
                {item.correo_verificado ? 'Sí' : 'No'}
              </td>
              <td className="px-4 py-3">
                <AdminStatusBadge estado={item.activo ? 'ACTIVO' : 'INACTIVO'} />
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDetalle(item)}
                    className="inline-flex min-h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 border-stone-300 text-stone-800 hover:bg-stone-100 focus-visible:ring-stone-400"
                  >
                    Ver
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmando(item)}
                    disabled={!user || item.id === String(user.id)}
                    className="inline-flex min-h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 border-stone-300 text-stone-700 hover:bg-stone-100 focus-visible:ring-stone-400 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                  >
                    {item.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      {detalle && (
        <AdminDialog titulo={`Detalle de ${detalle.nombre_completo}`} onCerrar={() => setDetalle(undefined)}>
          <dl className="mt-3 grid gap-2 text-sm text-stone-700 sm:grid-cols-2">
            <div>
              <dt className="font-medium">Correo</dt>
              <dd className="break-all">{detalle.correo}</dd>
            </div>
            <div>
              <dt className="font-medium">Teléfono</dt>
              <dd>{detalle.telefono}</dd>
            </div>
            <div>
              <dt className="font-medium">Rol</dt>
              <dd>{detalle.rol}</dd>
            </div>
            <div>
              <dt className="font-medium">Estado</dt>
              <dd>{detalle.activo ? 'Activo' : 'Inactivo'}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => setDetalle(undefined)}
            className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-stone-500"
          >
            Cerrar detalle
          </button>
        </AdminDialog>
      )}

      <AdminConfirmModal
        abierto={confirmando !== undefined}
        titulo={`${confirmando?.activo ? 'Desactivar' : 'Activar'} usuario`}
        descripcion={`¿Confirmas cambiar el estado de "${confirmando?.nombre_completo}"? No se puede desactivar la cuenta en uso ni el último administrador activo.`}
        textoConfirmar={confirmando?.activo ? 'Desactivar' : 'Activar'}
        onCancelar={() => setConfirmando(undefined)}
        onConfirmar={() => {
          if (confirmando) return confirmarCambio(confirmando)
        }}
      />
    </div>
    </AdminResourceState>
  )
}
