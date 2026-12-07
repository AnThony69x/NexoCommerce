import { formatPrice } from '../../utils/formatPrice'
import type { CartProduct } from '../../contexts/CartContext'
import { useCart } from '../../hooks/useCart'
import ImagenSuave from '../ui-tienda/ImagenSuave'
import TarjetaSuperficie from '../ui-tienda/TarjetaSuperficie'

type CartItemProps = {
  producto: CartProduct
  onEliminar: () => void
}

const BOTON_CANTIDAD =
  'flex h-10 w-10 items-center justify-center rounded-full border border-stone-300 text-lg text-brown transition-colors hover:border-rose-brand hover:text-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-brown'

export default function CartItem({ producto, onEliminar }: CartItemProps) {
  const { increaseQuantity, decreaseQuantity, cargando } = useCart()
  const { id, nombre, imagen, precioUnitario, cantidad, categoría, stock } = producto
  const subtotal = precioUnitario * cantidad
  const enTope = stock !== null && cantidad >= stock

  return (
    <TarjetaSuperficie como="article" className="grid gap-4 !p-4 sm:grid-cols-[112px_1fr_auto] sm:items-center">
      <ImagenSuave
        loading="lazy"
        decoding="async"
        src={imagen}
        alt={nombre}
        width={224}
        height={224}
        envoltura="w-28 overflow-hidden rounded-xl"
        className="aspect-square w-28 rounded-xl object-cover"
      />

      <div>
        <h3 className="font-display text-lg font-semibold text-brown">{nombre}</h3>
        <p className="mt-1 text-sm text-brown-soft">{categoría}</p>
        {producto.configuracion?.nombre && (
          <p className="mt-2 text-sm text-brown-soft">
            Diseño: {producto.configuracion.nombre}
            {producto.configuracion.costo_adicional > 0 && (
              <span> (+{formatPrice(producto.configuracion.costo_adicional)})</span>
            )}
          </p>
        )}
        {producto.comentario && (
          <p className="mt-2 whitespace-pre-wrap text-sm text-brown-soft">
            Indicaciones: {producto.comentario}
          </p>
        )}
        <p className="mt-3 text-sm text-brown-soft">
          Precio unitario: {formatPrice(precioUnitario)}
        </p>
        <p className="mt-1 text-sm text-brown-soft">
          {stock === null ? 'Disponibilidad confirmada por la tienda' : `Disponibles: ${stock}`}
        </p>
      </div>

      <div className="text-left sm:text-right">
        <div className="flex items-center gap-2 sm:justify-end">
          <button
            type="button"
            aria-label={cantidad <= 1 ? `Quitar ${nombre} del carrito` : `Disminuir cantidad de ${nombre}`}
            // Con una sola unidad, restar equivale a quitar el producto: se pide confirmación.
            onClick={() => (cantidad <= 1 ? onEliminar() : decreaseQuantity(id))}
            disabled={cargando}
            className={BOTON_CANTIDAD}
          >
            -
          </button>
          <span className="min-w-8 text-center text-base font-semibold text-brown">
            {cantidad}
          </span>
          <button
            type="button"
            aria-label={`Aumentar cantidad de ${nombre}`}
            onClick={() => increaseQuantity(id)}
            disabled={cargando || enTope}
            className={BOTON_CANTIDAD}
          >
            +
          </button>
        </div>
        <p className="mt-3 text-base font-semibold text-brown">
          Subtotal: <span className="text-rose-brand-ink">{formatPrice(subtotal)}</span>
        </p>
        <button
          type="button"
          onClick={onEliminar}
          disabled={cargando}
          className="mt-1 inline-flex min-h-10 items-center rounded-full px-3 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Eliminar
        </button>
      </div>
    </TarjetaSuperficie>
  )
}
