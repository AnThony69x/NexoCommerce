import { useRef, useState } from 'react'
import { useAdmin } from '../contexts/AdminContext'
import type { AdminFeedbackMessage, AdminPayment } from '../types/admin'
import { ApiError } from '../types/api'
import { aplicarErroresServidor, mensajeDeError } from '../utils/validaciones'

type Decision = 'APROBADO' | 'RECHAZADO'

export function useAdminPaymentReview(pagos: AdminPayment[], recargar: () => unknown) {
  const { cambiarEstadoPago } = useAdmin()
  const [confirmando, setConfirmando] = useState<{ pago: AdminPayment; estado: Decision }>()
  const [comentario, setComentario] = useState('')
  const [errorComentario, setErrorComentario] = useState<string>()
  const [error, setError] = useState<string>()
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const pendiente = useRef(false)

  function abrir(pago: AdminPayment, estado: Decision) {
    setComentario('')
    setErrorComentario(undefined)
    setError(undefined)
    setMensaje(null)
    setConfirmando({ pago, estado })
  }

  function cerrar() {
    if (!pendiente.current) setConfirmando(undefined)
  }

  async function confirmar() {
    if (!confirmando || pendiente.current) return
    const actual = pagos.find((pago) => pago.id === confirmando.pago.id)
    if (actual?.estado !== 'PENDIENTE' || (actual.pedidoEstado && actual.pedidoEstado !== 'PENDIENTE')) {
      setConfirmando(undefined)
      setMensaje({ tipo: 'error', texto: 'El pago ya no está disponible para revisión.' })
      void recargar()
      return
    }
    pendiente.current = true
    setOcupado(true)
    setError(undefined)
    setErrorComentario(undefined)
    try {
      await cambiarEstadoPago(actual.id, confirmando.estado, actual.metodo === 'TRANSFERENCIA' ? comentario.trim() || undefined : undefined)
      setMensaje({ tipo: 'exito', texto: `Pago ${confirmando.estado.toLowerCase()}.` })
      setConfirmando(undefined)
    } catch (causa) {
      let asociado = false
      const sueltos = aplicarErroresServidor<'comentario'>((_, detalle) => {
        asociado = true
        setErrorComentario(detalle.message)
      }, causa, actual.metodo === 'TRANSFERENCIA' ? { comentario_revision: 'comentario' } : {})
      const texto = mensajeDeError(causa, 'No se pudo verificar el pago.')
      if (causa instanceof ApiError && ([404, 409].includes(causa.status) || ['PAG_PEDIDO_NO_PENDIENTE', 'PAG_ESTADO_INVALIDO', 'PAG_PAGO_ACTIVO'].includes(causa.codigoError ?? ''))) {
        setConfirmando(undefined)
        setMensaje({ tipo: 'error', texto })
        void recargar()
      } else if (!asociado || sueltos.length) {
        setError([texto, ...sueltos].join(' '))
      }
    } finally {
      pendiente.current = false
      setOcupado(false)
    }
  }

  return { confirmando, comentario, setComentario, errorComentario, error, mensaje, ocupado, abrir, cerrar, confirmar }
}
