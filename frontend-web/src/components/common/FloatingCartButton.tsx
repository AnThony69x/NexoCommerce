import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import IconoVivo from '../ui-tienda/IconoAnimado'
import { CartIcon } from '../icons/cart'

export default function FloatingCartButton() {
  const location = useLocation()
  const { totalItems } = useCart()

  // Oculto también en /checkout: a ancho completo el botón fijo quedaba
  // encima del resumen y podía tapar "Confirmar pedido".
  if (location.pathname === '/carrito' || location.pathname === '/checkout') {
    return null
  }

  // En el detalle de producto, la barra de compra fija ocupa el borde inferior del móvil.
  const enDetalle = location.pathname.startsWith('/productos/')

  return (
    <Link
      to="/carrito"
      aria-label={`Ir al carrito, ${totalItems} productos`}
      className={`fixed bottom-6 right-6 z-20 flex ${enDetalle ? 'max-lg:hidden' : ''} h-12 items-center gap-2 rounded-full bg-rose-brand-dark px-4 text-sm font-medium text-white shadow-xl shadow-rose-brand/30 transition-all hover:-translate-y-0.5 hover:bg-rose-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2`}
    >
      <IconoVivo Icono={CartIcon} size={20} />
      {totalItems > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-rose-brand-ink">
          {totalItems}
        </span>
      )}
    </Link>
  )
}
