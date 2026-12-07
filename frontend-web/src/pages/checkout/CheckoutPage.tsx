import { useState } from 'react'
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
import { registrarPago } from '../../services/paymentsService'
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
  const { items, subtotal, total, clearCart, recargar } = useCart()
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PASARELA')
  const [referenciaPasarela, setReferenciaPasarela] = useState('')
  const [comprobante, setComprobante] = useState<File | null>(null)
  const [pedidoConfirmado, setPedidoConfirmado] =
    useState<PedidoConfirmado | null>(null)
  const [creando, setCreando] = useState(false)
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

  async function confirmarPedido(datos: DeliveryFormData) {
    if (!user || pedidoConfirmado || creando) return
    // El pago se valida aquí porque no es parte del formulario de entrega.
    const falloReferencia = paymentMethod === 'PASARELA' ? validarReferenciaPago(referenciaPasarela) : true
    const falloComprobante = paymentMethod === 'TRANSFERENCIA' ? validarComprobante(comprobante) : true
    setErrorReferencia(falloReferencia === true ? undefined : falloReferencia)
    setErrorComprobante(falloComprobante === true ? undefined : falloComprobante)
    if (falloReferencia !== true || falloComprobante !== true) {
      setErrorPedido('Revisa los datos marcados antes de confirmar.')
      return
    }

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
      await clearCart()
      let errorPago: string | undefined
      try {
        await registrarPago({
          pedidoId: pedido.id,
          monto: pedido.total,
          metodo: paymentMethod,
          referencia: referenciaPasarela,
          comprobante,
        })
      } catch (falloPago) {
        errorPago = mensajeDeError(falloPago, 'No se pudo registrar el pago.')
      }
      setPedidoConfirmado({
        pedidoId: pedido.id,
        numero: pedido.numero,
        clienteNombre: user.nombre_completo,
        datos,
        metodoPago: paymentMethod,
        subtotal: pedido.subtotal,
        envio: Math.max(pedido.total - pedido.subtotal, 0),
        total: pedido.total,
        errorPago,
      })
    } catch (falla) {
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
      setCreando(false)
    }
  }

  async function reintentarPago() {
    if (!pedidoConfirmado || reintentandoPago) return
    setReintentandoPago(true)
    try {
      await registrarPago({
        pedidoId: pedidoConfirmado.pedidoId,
        monto: pedidoConfirmado.total,
        metodo: paymentMethod,
        referencia: referenciaPasarela,
        comprobante,
      })
      setPedidoConfirmado({ ...pedidoConfirmado, errorPago: undefined })
    } catch (error) {
      setPedidoConfirmado({
        ...pedidoConfirmado,
        errorPago: mensajeDeError(error, 'No se pudo registrar el pago.'),
      })
    } finally {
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
            onSubmit={methods.handleSubmit(confirmarPedido)}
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
              {errorPedido && <AlertaError titulo="No pudimos confirmar tu pedido" mensaje={errorPedido} />}
              <Boton type="submit" tamano="lg" animado={!creando} disabled={creando || items.length === 0} className="mt-6 w-full">
                {creando ? 'Confirmando…' : 'Confirmar pedido'}
              </Boton>
            </aside>
          </form>
        </FormProvider>
      </div>
    </main>
  )
}
