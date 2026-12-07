import type { DeliveryFormData, PaymentMethod } from '../../types/checkout'
import { formatPrice } from '../../utils/formatPrice'
import { PartyPopperIcon } from '../icons/party-popper'
import Boton from '../ui-tienda/Boton'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import TarjetaSuperficie from '../ui-tienda/TarjetaSuperficie'
import TituloPagina from '../ui-tienda/TituloPagina'

export type PedidoConfirmado = {
  pedidoId: string
  numero: string
  clienteNombre: string
  datos: DeliveryFormData
  metodoPago: PaymentMethod
  subtotal: number
  envio: number
  total: number
  errorPago?: string
  estadoPago?: string
  avisoPago?: string
}

type OrderConfirmationProps = {
  pedido: PedidoConfirmado
  onReintentarPago: () => Promise<void>
  reintentando: boolean
}

export default function OrderConfirmation({ pedido, onReintentarPago, reintentando }: OrderConfirmationProps) {
  return (
    <main className="min-h-screen bg-stone-50 px-4 py-10 sm:px-6 lg:px-8">
      <TarjetaSuperficie como="section" className="mx-auto max-w-2xl text-center sm:!p-10">
        <div aria-hidden="true" className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-soft text-rose-brand-dark">
          <IconoAnimado Icono={PartyPopperIcon} size={32} />
        </div>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
          Pedido registrado
        </p>
        <TituloPagina className="mt-3">Gracias por tu compra</TituloPagina>
        <p role={pedido.errorPago ? 'alert' : 'status'} className={`mt-4 text-sm leading-6 ${pedido.errorPago ? 'text-rose-700' : 'text-brown-soft'}`}>
          {pedido.errorPago
            ? `El pedido se creó, pero no se pudo confirmar el pago: ${pedido.errorPago}`
            : pedido.estadoPago ?? 'El pedido se registró y el pago quedó pendiente de revisión.'}
        </p>

        {pedido.avisoPago && <p role="alert" className="mt-2 text-sm text-rose-700">{pedido.avisoPago}</p>}

        <dl className="mx-auto mt-8 max-w-sm space-y-4 text-left text-sm text-brown-soft">
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Número de pedido</dt>
            <dd className="font-semibold text-brown">{pedido.numero}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Cliente</dt>
            <dd className="font-medium text-brown">{pedido.clienteNombre}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Teléfono</dt>
            <dd className="font-medium text-brown">{pedido.datos.telefono}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Entrega</dt>
            <dd className="font-medium text-brown">
              {pedido.datos.tipoEntrega === 'DOMICILIO' ? pedido.datos.direccion : 'Retiro en tienda'}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Fecha de entrega</dt>
            <dd className="font-medium text-brown">{pedido.datos.fechaEntrega}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Método de pago</dt>
            <dd className="font-medium text-brown">{pedido.metodoPago === 'PASARELA' ? 'Referencia de pago' : 'Transferencia'}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Subtotal</dt>
            <dd className="font-medium text-brown">{formatPrice(pedido.subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-stone-200 pb-3">
            <dt>Envío</dt>
            <dd className="font-medium text-brown">{formatPrice(pedido.envio)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-base">
            <dt>Total</dt>
            <dd className="font-semibold text-brown">{formatPrice(pedido.total)}</dd>
          </div>
        </dl>

        {pedido.errorPago && (
          <Boton onClick={() => void onReintentarPago()} disabled={reintentando} className="mt-6">
            {reintentando ? 'Reintentando…' : 'Reintentar registro del pago'}
          </Boton>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Boton to="/pedidos" tamano="lg" animado>
            Ver mis pedidos
          </Boton>
          <Boton to="/" tamano="lg" variante="secundario">
            Volver al inicio
          </Boton>
        </div>
      </TarjetaSuperficie>
    </main>
  )
}
