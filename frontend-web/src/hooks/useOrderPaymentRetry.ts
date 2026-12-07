import { useRef, useState } from 'react'
import { consultarPagoPedido, mensajeEstadoPago, registrarPagoConConsulta, type PagoPedido } from '../services/paymentsService'
import type { AdminOrder } from '../types/admin'
import type { PaymentMethod } from '../types/checkout'
import { ApiError } from '../types/api'
import { aplicarErroresServidor, mensajeDeError, validarReferenciaPago, validarComprobante } from '../utils/validaciones'

type Campo = 'referencia' | 'comprobante'
type PedidoPago = Pick<AdminOrder, 'estado' | 'total'>

export function admiteReintentoPago(pedido: PedidoPago | null, pago: PagoPedido | null | undefined) {
  return pedido?.estado === 'PENDIENTE' && (pago === null || pago?.estado === 'RECHAZADO')
}

export function useOrderPaymentRetry(id: string | undefined, pedido: PedidoPago | null, pago: PagoPedido | null | undefined, recargar: () => void) {
  const [metodo, setMetodo] = useState<PaymentMethod>('PASARELA')
  const [referencia, setReferencia] = useState('')
  const [comprobante, setComprobante] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [campos, setCampos] = useState<Partial<Record<Campo, string>>>({})
  const [error, setError] = useState<string>()
  const [mensaje, setMensaje] = useState<string>()
  const completado = useRef<PedidoPago | null>(null)
  const pendiente = useRef(false)
  const habilitado = admiteReintentoPago(pedido, pago)

  async function enviar() {
    if (!id || !pedido || !habilitado || pendiente.current || completado.current === pedido) return
    setError(undefined)
    setMensaje(undefined)
    const texto = referencia.trim()
    const resultado = metodo === 'TRANSFERENCIA' ? validarComprobante(comprobante) : validarReferenciaPago(texto)
    if (resultado !== true) {
      setCampos({ [metodo === 'TRANSFERENCIA' ? 'comprobante' : 'referencia']: resultado })
      return
    }
    setCampos({})
    pendiente.current = true
    setEnviando(true)
    try {
      const actual = await consultarPagoPedido(id)
      if (!admiteReintentoPago(pedido, actual) || actual?.id !== pago?.id) {
        if (actual) setMensaje(mensajeEstadoPago(actual))
        recargar()
        return
      }

      const registro = await registrarPagoConConsulta({ pedidoId: id, monto: pedido.total, metodo, referencia: texto, comprobante }, actual?.id)
      completado.current = pedido
      setReferencia('')
      setComprobante(null)
      setMensaje([registro.aviso, mensajeEstadoPago(registro.pago)].filter(Boolean).join(' '))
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
    habilitado, metodo, cambiarMetodo, referencia, setReferencia, comprobante, setComprobante,
    enviando, campos, error, mensaje, enviar,
  }
}
