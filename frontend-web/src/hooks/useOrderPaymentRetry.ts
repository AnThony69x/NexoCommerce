import { useRef, useState } from 'react'
import { registrarPago } from '../services/paymentsService'
import type { AdminOrder } from '../types/admin'
import type { PaymentMethod } from '../types/checkout'
import { ApiError } from '../types/api'
import { aplicarErroresServidor, mensajeDeError, REFERENCIA_MAX, validarComprobante } from '../utils/validaciones'

type Campo = 'referencia' | 'comprobante'
type PedidoPago = Pick<AdminOrder, 'estado' | 'pago_estado' | 'total'>

export function admiteReintentoPago(pedido: PedidoPago | null) {
  return pedido?.estado === 'PENDIENTE' && pedido.pago_estado === 'RECHAZADO'
}

export function useOrderPaymentRetry(id: string | undefined, pedido: PedidoPago | null, recargar: () => void) {
  const [metodo, setMetodo] = useState<PaymentMethod>('PASARELA')
  const [referencia, setReferencia] = useState('')
  const [comprobante, setComprobante] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [campos, setCampos] = useState<Partial<Record<Campo, string>>>({})
  const [error, setError] = useState<string>()
  const [mensaje, setMensaje] = useState<string>()
  const completado = useRef<PedidoPago | null>(null)
  const [pedidoRegistrado, setPedidoRegistrado] = useState<PedidoPago | null>(null)
  const pendiente = useRef(false)
  const habilitado = admiteReintentoPago(pedido)

  async function enviar() {
    if (!id || !pedido || !habilitado || pendiente.current || completado.current === pedido) return
    setError(undefined)
    setMensaje(undefined)
    const texto = referencia.trim()
    const resultado = metodo === 'TRANSFERENCIA' ? validarComprobante(comprobante)
      : !texto ? 'Ingresa la referencia de pago.'
        : [...texto].length > REFERENCIA_MAX ? `La referencia no puede superar los ${REFERENCIA_MAX} caracteres.` : true
    if (resultado !== true) {
      setCampos({ [metodo === 'TRANSFERENCIA' ? 'comprobante' : 'referencia']: resultado })
      return
    }
    setCampos({})
    pendiente.current = true
    setEnviando(true)
    try {
      await registrarPago({ pedidoId: id, monto: pedido.total, metodo, referencia: texto, comprobante })
      completado.current = pedido
      setPedidoRegistrado(pedido)
      setMensaje('Nuevo pago registrado y pendiente de revisión.')
      recargar()
    } catch (causa) {
      const asociados: Partial<Record<Campo, string>> = {}
      const mapa: Record<string, Campo> = metodo === 'TRANSFERENCIA'
        ? { archivo: 'comprobante', multimedia_id: 'comprobante' }
        : { referencia_pasarela: 'referencia' }
      const sueltos = aplicarErroresServidor<Campo>((campo, detalle) => { asociados[campo] = detalle.message }, causa, mapa)
      const texto = mensajeDeError(causa, 'No se pudo registrar el pago.')
      if (metodo === 'PASARELA' && causa instanceof ApiError && causa.codigoError === 'PAG_REFERENCIA_DUPLICADA') {
        asociados.referencia = texto
      }
      setCampos(asociados)
      if ((!asociados.referencia && !asociados.comprobante) || sueltos.length) setError([texto, ...sueltos].join(' '))
      if (causa instanceof ApiError && ([404, 409].includes(causa.status) ||
        ['PAG_PEDIDO_NO_PENDIENTE', 'PAG_PAGO_ACTIVO'].includes(causa.codigoError ?? ''))) recargar()
    } finally {
      pendiente.current = false
      setEnviando(false)
    }
  }

  function cambiarMetodo(valor: PaymentMethod) {
    setMetodo(valor)
    setCampos({})
    setError(undefined)
  }

  return {
    habilitado, registrado: pedido !== null && pedidoRegistrado === pedido, metodo, cambiarMetodo, referencia, setReferencia, comprobante, setComprobante,
    enviando, campos, error, mensaje, enviar,
  }
}
