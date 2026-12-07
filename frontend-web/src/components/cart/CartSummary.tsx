import { formatPrice } from '../../utils/formatPrice'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { ArrowRightIcon } from '../icons/arrow-right'
import Boton from '../ui-tienda/Boton'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import TarjetaSuperficie from '../ui-tienda/TarjetaSuperficie'

export default function CartSummary() {
  const { items, subtotal, total } = useCart()
  const { isAuthenticated } = useAuth()

  const shippingCost = items.length > 0 ? total - subtotal : 0

  return (
    <TarjetaSuperficie como="section">
      <h2 className="font-display text-xl font-semibold text-brown">
        Resumen del pedido
      </h2>
      <div className="mt-5 space-y-3 border-b border-stone-200 pb-5 text-base text-brown-soft">
        <div className="flex justify-between gap-4">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Envío</span>
          <span>{formatPrice(shippingCost)}</span>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-4 pt-5 text-brown">
        <span className="text-base font-semibold">Total</span>
        <span className="font-display text-3xl font-semibold text-rose-brand-ink">{formatPrice(total)}</span>
      </div>

      <Boton
        to={isAuthenticated ? '/checkout' : '/login'}
        estado={isAuthenticated ? undefined : { from: '/checkout' }}
        tamano="lg"
        animado
        className="mt-6 w-full"
      >
        Ir al checkout
        <IconoAnimado Icono={ArrowRightIcon} size={18} />
      </Boton>
    </TarjetaSuperficie>
  )
}
