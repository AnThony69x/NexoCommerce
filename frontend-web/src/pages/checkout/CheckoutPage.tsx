import { useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import BackButton from '../../components/common/BackButton'
import DeliveryForm from '../../components/checkout/DeliveryForm'
import CheckoutSummary from '../../components/checkout/CheckoutSummary'
import OrderConfirmation, {
  type PedidoConfirmado,
} from '../../components/checkout/OrderConfirmation'
import PaymentMethodSelector from '../../components/checkout/PaymentMethodSelector'
import type { PaymentMethod } from '../../types/checkout'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { crearPedido } from '../../services/ordersService'
import {
  consultarPagoPedido,
  esErrorDeResultadoIncierto,
  mensajeEstadoPago,
  registrarPagoConConsulta,
} from '../../services/paymentsService'
import Boton from '../../components/ui-tienda/Boton'
import TituloPagina from '../../components/ui-tienda/TituloPagina'
import AlertaError from '../../components/formularios/AlertaError'
import {
  aplicarErroresServidor,
  mensajeDeError,
  normalizarTelefono,
  validarComprobante,
  validarReferenciaPago,
} from '../../utils/validaciones'
import { ApiError } from '../../types/api'
import {
  deliveryFormDefaultValues,
  type DeliveryFormData,
} from '../../types/checkout'

export default function CheckoutPage() {
  const { user } = useAuth()
  const { items, subtotal, total, cargando, recargar } = useCart()
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PASARELA')
  const [referenciaPasarela, setReferenciaPasarela] = useState('')
  const [comprobante, setComprobante] = useState<File | null>(null)
  const [pedidoConfirmado, setPedidoConfirmado] =
    useState<PedidoConfirmado | null>(null)
  const [creando, setCreando] = useState(false)
  const [pedidoIncierto, setPedidoIncierto] = useState(false)
  const operacionPendiente = useRef(false)
  const [reintentandoPago, setReintentandoPago] = useState(false)
  const [errorPedido, setErrorPedido] = useState<string | null>(null)
  const [errorReferencia, setErrorReferencia] = useState<string>()
  const [errorComprobante, setErrorComprobante] = useState<string>()
  const methods = useForm<DeliveryFormData>({
    defaultValues: {
      ...deliveryFormDefaultValues,
      telefono: user?.telefono ?? '',
    },
  })

  async function resolverPago(pedido: PedidoConfirmado, consultarPrimero: boolean): Promise<PedidoConfirmado> {
    try {
      const actual = consultarPrimero ? await consultarPagoPedido(pedido.pedidoId) : null
      const resultado = actual ? { pago: actual, aviso: undefined } : await registrarPagoConConsulta({
        pedidoId: pedido.pedidoId,
        monto: pedido.total,
        metodo: paymentMethod,
        referencia: referenciaPasarela,
        comprobante,
      })
      return {
        ...pedido,
        metodoPago: resultado.pago.metodo,
        errorPago: undefined,
        estadoPago: mensajeEstadoPago(resultado.pago),
        avisoPago: resultado.aviso,
      }
    } catch (error) {
      return {
        ...pedido,
        errorPago: mensajeDeError(error, 'No se pudo confirmar el estado del pago.'),
        estadoPago: undefined,
        avisoPago: undefined,
      }
    }
  }

  async function confirmarPedido(datos: DeliveryFormData) {
    if (!user || pedidoConfirmado || pedidoIncierto || operacionPendiente.current || cargando || items.length === 0) return
    // El pago se valida aquí porque no es parte del formulario de entrega.
    const falloReferencia = paymentMethod === 'PASARELA' ? validarReferenciaPago(referenciaPasarela) : true
    const falloComprobante = paymentMethod === 'TRANSFERENCIA' ? validarComprobante(comprobante) : true
    setErrorReferencia(falloReferencia === true ? undefined : falloReferencia)
    setErrorComprobante(falloComprobante === true ? undefined : falloComprobante)
    if (falloReferencia !== true || falloComprobante !== true) {
      setErrorPedido('Revisa los datos marcados antes de confirmar.')
      return
    }

    operacionPendiente.current = true
    setCreando(true)
    setErrorPedido(null)
    try {
      const pedido = await crearPedido({
        clienteNombre: user.nombre_completo,
        clienteCorreo: user.correo,
        clienteTelefono: normalizarTelefono(datos.telefono),
        direccion: datos.tipoEntrega === 'DOMICILIO' ? datos.direccion : '',
        fechaEntrega: datos.fechaEntrega,
        metodoPago: paymentMethod,
        items: items.map((item) => ({
          productoNombre: item.nombre,
          cantidad: item.cantidad,
          precioUnitario: item.precioUnitario,
        })),
        subtotal,
        envio: 0,
        total,
      })
      void recargar()
      setPedidoConfirmado(await resolverPago({
        pedidoId: pedido.id,
        numero: pedido.numero,
        clienteNombre: user.nombre_completo,
        datos,
        metodoPago: paymentMethod,
        subtotal: pedido.subtotal,
        envio: Math.max(pedido.total - pedido.subtotal, 0),
        total: pedido.total,
      }, false))
    } catch (falla) {
      if (esErrorDeResultadoIncierto(falla)) {
        setPedidoIncierto(true)
        setErrorPedido('No recibimos confirmación. Revisa Mis pedidos antes de intentar crear otro pedido.')
        void recargar()
        return
      }
      if (falla instanceof ApiError && falla.codigoError === 'PED_PRECIO_CAMBIADO') {
        await recargar()
        setErrorPedido('El precio cambió. Revisa el total actualizado y confirma de nuevo.')
        return
      }
      // Los errores 422 se pegan a su campo (el foco va al primero); el resto se muestra como resumen.
      let yaEnfocado = false
      const sueltos = aplicarErroresServidor<keyof DeliveryFormData>((campo, error) => {
        methods.setError(campo, error, { shouldFocus: !yaEnfocado })
        yaEnfocado = true
      }, falla, {
        telefono_contacto: 'telefono',
        direccion_entrega: 'direccion',
        fecha_entrega: 'fechaEntrega',
        tipo_entrega: 'tipoEntrega',
      })
      setErrorPedido(
        sueltos.length > 0 ? sueltos.join(' ') : mensajeDeError(falla, 'No se pudo confirmar el pedido. Intenta nuevamente.'),
      )
    } finally {
      operacionPendiente.current = false
      setCreando(false)
    }
  }

  async function reintentarPago() {
    if (!pedidoConfirmado || operacionPendiente.current) return
    operacionPendiente.current = true
    setReintentandoPago(true)
    try {
      setPedidoConfirmado(await resolverPago(pedidoConfirmado, true))
    } finally {
      operacionPendiente.current = false
      setReintentandoPago(false)
    }
  }

  if (pedidoConfirmado) {
    return <OrderConfirmation pedido={pedidoConfirmado} onReintentarPago={reintentarPago} reintentando={reintentandoPago} />
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <BackButton fallback="/carrito" />
        <section>
          <TituloPagina>Finalizar compra</TituloPagina>
        </section>

        <FormProvider {...methods}>
          <form
            onSubmit={(event) => void methods.handleSubmit(confirmarPedido)(event)}
            noValidate
            className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start"
          >
            <div className="space-y-6">
              <DeliveryForm />
              <PaymentMethodSelector
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                referenciaPasarela={referenciaPasarela}
                onReferenciaChange={setReferenciaPasarela}
                comprobante={comprobante}
                onComprobanteChange={setComprobante}
                errorReferencia={errorReferencia}
                errorComprobante={errorComprobante}
              />
            </div>

            <aside className="space-y-4">
              <CheckoutSummary />
              {errorPedido && <AlertaError titulo={pedidoIncierto ? "Confirmación del pedido pendiente" : "No pudimos confirmar tu pedido"} mensaje={errorPedido} />}
              {pedidoIncierto && <Boton to="/pedidos" className="mt-4">Ver mis pedidos</Boton>}
              <Boton type="submit" tamano="lg" animado={!creando} disabled={creando || cargando || pedidoIncierto || items.length === 0} className="mt-6 w-full">
                {creando ? 'Confirmando…' : 'Confirmar pedido'}
              </Boton>
            </aside>
          </form>
        </FormProvider>
      </div>
    </main>
  )
}
