import { useRef, useState } from 'react'
import { useAdmin } from '../contexts/AdminContext'
import { obtenerPedidoAdmin } from '../services/adminService'
import type { AdminFeedbackMessage, AdminOrder, PedidoEstado } from '../types/admin'
import { ApiError } from '../types/api'
import { mensajeDeError } from '../utils/validaciones'
import { useAsync } from './useAsync'

const acciones: Partial<Record<PedidoEstado, { estado: PedidoEstado; texto: string }>> = {
  PENDIENTE: { estado: 'EN_PREPARACION', texto: 'Iniciar preparación' },
  EN_PREPARACION: { estado: 'LISTO', texto: 'Marcar como listo' },
  LISTO: { estado: 'ENTREGADO', texto: 'Marcar como entregado' },
}

export function operacionPedido(pedido: Pick<AdminOrder, 'estado' | 'pago_estado'> | null) {
  return {
    accion: pedido ? acciones[pedido.estado] : undefined,
    bloqueado: pedido?.estado === 'PENDIENTE' && pedido.pago_estado !== 'APROBADO',
  }
}

export function useAdminOrderDetail(id: string) {
  const { cambiarEstadoPedido } = useAdmin()
  const [confirmando, setConfirmando] = useState(false)
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)
  const pendiente = useRef(false)
  const recurso = useAsync(async () => {
    if (!/^[1-9]\d*$/.test(id)) return null
    try {
      return await obtenerPedidoAdmin(id)
    } catch (causa) {
      if (causa instanceof ApiError && causa.status === 404) return null
      throw new Error(mensajeDeError(causa, 'No se pudo cargar el pedido.'), { cause: causa })
    }
  }, [id])
  const { accion, bloqueado } = operacionPedido(recurso.data)

  async function confirmarAvance() {
    if (!accion || bloqueado || recurso.loading || recurso.error || pendiente.current) return
    pendiente.current = true
    try {
      await cambiarEstadoPedido(id, accion.estado)
      setMensaje({ tipo: 'exito', texto: 'Estado actualizado.' })
    } catch (causa) {
      const obsoleto = causa instanceof ApiError && ([404, 409].includes(causa.status) ||
        ['PED_ESTADO_INVALIDO', 'PED_PAGO_NO_APROBADO', 'PED_NO_ENCONTRADO'].includes(causa.codigoError ?? ''))
      const texto = mensajeDeError(causa, 'No se pudo cambiar el estado del pedido.')
      if (!obsoleto) throw new Error(texto, { cause: causa })
      setMensaje({ tipo: 'error', texto })
    } finally {
      pendiente.current = false
    }
    setConfirmando(false)
    recurso.recargar()
  }

  return { ...recurso, accion, bloqueado, confirmando, setConfirmando, mensaje, confirmarAvance }
}
