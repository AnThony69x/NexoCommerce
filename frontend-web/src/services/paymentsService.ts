import { apiClient } from './api'
import { ApiError, type ApiEnvelope } from '../types/api'
import type { PaymentMethod } from '../types/checkout'

export type PagoPedido = {
  id: number
  pedido_id: number
  metodo: PaymentMethod
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'REEMBOLSADO'
  comprobante: { comentario_revision: string | null } | null
}

export async function consultarPagoPedido(pedidoId: string): Promise<PagoPedido | null> {
  const { data } = await apiClient.get<ApiEnvelope<PagoPedido | null>>(`/pedidos/${pedidoId}/pago`)
  if (data.data && String(data.data.pedido_id) !== pedidoId) {
    throw new Error('El pago recibido no corresponde al pedido.')
  }
  return data.data
}

export function esErrorDeResultadoIncierto(error: unknown) {
  return error instanceof ApiError && (error.status === 0 || error.status >= 500)
}

function esPagoActivo(pago: PagoPedido) {
  return pago.estado === 'PENDIENTE' || pago.estado === 'APROBADO'
}

export function mensajeEstadoPago(pago: PagoPedido) {
  const mensajes = {
    PENDIENTE: 'El pago quedó pendiente de revisión.',
    APROBADO: 'El pago está aprobado.',
    RECHAZADO: 'El pago fue rechazado. Consulta el detalle del pedido para reintentar.',
    REEMBOLSADO: 'El pago figura como reembolsado.',
  }
  return mensajes[pago.estado]
}

export async function registrarPago(datos: {
  pedidoId: string
  monto: number
  metodo: PaymentMethod
  referencia?: string
  comprobante?: File | null
}): Promise<PagoPedido> {

  let multimediaId: number | undefined
  if (datos.metodo === 'TRANSFERENCIA') {
    if (!datos.comprobante) throw new Error('Selecciona el comprobante de transferencia.')
    const formulario = new FormData()
    formulario.append('archivo', datos.comprobante)
    formulario.append('destino', 'comprobantes')
    const subida = await apiClient.post<ApiEnvelope<{ id: number }>>('/multimedia', formulario)
    multimediaId = subida.data.data.id
  }

  const { data } = await apiClient.post<ApiEnvelope<PagoPedido>>('/pagos', {
    pedido_id: Number(datos.pedidoId),
    metodo: datos.metodo,
    monto: datos.monto.toFixed(2),
    ...(datos.metodo === 'TRANSFERENCIA'
      ? { multimedia_id: multimediaId }
      : { referencia_pasarela: datos.referencia?.trim() }),
  })
  return data.data
}

export async function registrarPagoConConsulta(datos: Parameters<typeof registrarPago>[0], pagoAnteriorId?: number) {
  try {
    return { pago: await registrarPago(datos) }
  } catch (error) {
    const conflicto = error instanceof ApiError && error.codigoError === 'PAG_PAGO_ACTIVO'
    if (!conflicto && !esErrorDeResultadoIncierto(error)) throw error

    // Si también falla la lectura, conserva el error original y deja el resultado sin confirmar.
    const pago = await consultarPagoPedido(datos.pedidoId).catch(() => null)
    if (!pago || (conflicto ? !esPagoActivo(pago) : pago.id === pagoAnteriorId)) throw error
    return { pago, aviso: conflicto ? 'El pedido ya tiene un pago activo (PAG_PAGO_ACTIVO).' : undefined }
  }
}
