import { useCart } from '../../hooks/useCart'
import { formatPrice } from '../../utils/formatPrice'
import TarjetaSuperficie from '../ui-tienda/TarjetaSuperficie'

export default function CheckoutSummary() {
  const { items, subtotal, total } = useCart()

  const shippingCost = items.length > 0 ? total - subtotal : 0

  return (
    <TarjetaSuperficie como="section">
      <h2 className="font-display text-xl font-semibold text-brown">
        Resumen del pedido
      </h2>

      <div className="mt-5 space-y-4 border-b border-stone-200 pb-5 text-base text-brown-soft">
        {items.map((item) => (
          <div key={item.id} className="flex justify-between gap-4">
            <div>
              <p className="font-medium text-brown">{item.nombre}</p>
              <p className="mt-1">Cantidad: {item.cantidad}</p>
            </div>
            <span>{formatPrice(item.precioUnitario * item.cantidad)}</span>
          </div>
        ))}
        <div className="flex justify-between gap-4">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Costo de envío</span>
          <span>{formatPrice(shippingCost)}</span>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-4 pt-5 text-brown">
        <span className="text-base font-semibold">Total final</span>
        <span className="font-display text-3xl font-semibold text-rose-brand-ink">{formatPrice(total)}</span>
      </div>
    </TarjetaSuperficie>
  )
}
