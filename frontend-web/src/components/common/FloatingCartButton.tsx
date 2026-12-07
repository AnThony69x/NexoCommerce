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

  return (
    <Link
      to="/carrito"
      aria-label={`Ir al carrito, ${totalItems} productos`}
      className="fixed bottom-6 right-6 z-20 flex h-12 items-center gap-2 rounded-full bg-stone-800 px-4 text-sm font-medium text-white shadow-xl transition-colors hover:bg-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2"
    >
      <IconoVivo Icono={CartIcon} size={20} />
      {totalItems > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-700 px-1 text-xs font-semibold text-white">
          {totalItems}
        </span>
      )}
    </Link>
  )
}
