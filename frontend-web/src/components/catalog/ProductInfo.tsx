import { useState, type ReactNode } from 'react'
import { formatPrice } from '../../utils/formatPrice'
import { limitarCantidad } from '../../utils/validaciones'
import { CheckIcon } from '../icons/check'
import { CreditCardIcon } from '../icons/credit-card'
import { HandHeartIcon } from '../icons/hand-heart'
import { TruckIcon } from '../icons/truck'
import Boton from '../ui-tienda/Boton'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import TituloPagina from '../ui-tienda/TituloPagina'

type ProductInfoProps = {
  nombre: string
  categoría: string
  /** Precio en number; el formato $18.00 se aplica solo al renderizar. */
  precio: number
  /** null = sin control de stock: disponible y sin límite de cantidad. */
  requiereConfiguracion?: boolean
  stock: number | null
  descripción: string | null
  onAddToCart: (quantity: number) => void | Promise<void>
  /** Unidades que se acaban de agregar al carrito; null = sin aviso. */
  agregadas?: number | null
  onCerrarAviso?: () => void
  /** Contenido entre la descripción y la compra (por ejemplo, la personalización). */
  children?: ReactNode
}

const BOTON_CANTIDAD =
  'flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 bg-white text-xl text-brown transition-colors hover:border-rose-brand hover:text-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-brown'

const GARANTIAS = [
  { Icono: HandHeartIcon, texto: 'Hecho a mano, con dedicación artesanal' },
  { Icono: TruckIcon, texto: 'Envíos a toda Ecuador' },
  { Icono: CreditCardIcon, texto: 'Pago con tarjeta o transferencia' },
]

export default function ProductInfo({
  nombre,
  categoría,
  precio,
  stock,
  requiereConfiguracion = false,
  descripción,
  onAddToCart,
  agregadas = null,
  onCerrarAviso,
  children,
}: ProductInfoProps) {
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const agotado = stock !== null && stock <= 0
  const conLimite = stock !== null

  const textoBoton = agotado
    ? 'Producto agotado'
    : adding
      ? 'Agregando…'
      : requiereConfiguracion
        ? 'Elige una plantilla o sube tu diseño'
        : 'Agregar al carrito'
  const deshabilitado = agotado || adding || requiereConfiguracion

  async function agregar() {
    setAdding(true)
    try {
      await onAddToCart(limitarCantidad(quantity, stock) || 1)
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">{categoría}</p>
        <TituloPagina className="mt-2">{nombre}</TituloPagina>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="font-display text-3xl font-semibold text-rose-brand-ink sm:text-4xl">{formatPrice(precio)}</p>
          {agotado ? (
            <span className="rounded-full bg-stone-200 px-3 py-1 text-sm font-semibold text-stone-700">Agotado</span>
          ) : conLimite ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-soft px-3 py-1 text-sm font-medium text-rose-brand-ink">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-brand-dark" />
              Solo {stock} disponibles
            </span>
          ) : null}
        </div>
        {descripción && <p className="mt-5 text-base leading-7 text-brown-soft">{descripción}</p>}
      </div>


      {children}

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <label htmlFor="quantity" className="text-sm font-semibold text-brown">
          Cantidad
        </label>
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            aria-label="Disminuir cantidad"
            onClick={() => setQuantity((q) => limitarCantidad(q - 1, stock) || 1)}
            disabled={agotado || quantity <= 1}
            className={BOTON_CANTIDAD}
          >
            −
          </button>
          <input
            id="quantity"
            type="number"
            min="1"
            max={stock ?? undefined}
            value={quantity}
            disabled={agotado}
            onChange={(event) => {
              setQuantity(limitarCantidad(Number(event.target.value), stock) || 1)
            }}
            className="min-h-11 w-20 rounded-xl border border-stone-300 bg-white px-2 text-center text-lg font-semibold text-brown outline-none focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="button"
            aria-label="Aumentar cantidad"
            onClick={() => setQuantity((q) => limitarCantidad(q + 1, stock) || 1)}
            disabled={agotado || (stock !== null && quantity >= stock)}
            className={BOTON_CANTIDAD}
          >
            +
          </button>
        </div>

        {/* En escritorio el botón va aquí; en móvil lo reemplaza la barra fija de abajo. */}
        <div className="mt-5 hidden lg:block">
          <Boton onClick={agregar} disabled={deshabilitado} tamano="lg" animado={!deshabilitado} className="w-full">
            {textoBoton}
          </Boton>
        </div>

        {agregadas !== null && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
          >
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white">
                <IconoAnimado Icono={CheckIcon} size={16} continuo={false} />
              </span>
              {agregadas === 1 ? 'Agregaste 1 unidad al carrito' : `Agregaste ${agregadas} unidades al carrito`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Boton to="/carrito" tamano="md" animado>
                Ver carrito
              </Boton>
              <Boton variante="secundario" onClick={onCerrarAviso}>
                Seguir comprando
              </Boton>
            </div>
          </div>
        )}
      </div>

      <ul className="flex flex-wrap gap-x-6 gap-y-3 border-t border-stone-200 pt-5">
        {GARANTIAS.map(({ Icono, texto }) => (
          <li key={texto} className="flex items-center gap-2.5 text-sm text-brown">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-brand-dark">
              <IconoAnimado Icono={Icono} size={18} />
            </span>
            {texto}
          </li>
        ))}
      </ul>

      {/* En móvil, la compra queda siempre a la vista en una barra fija inferior. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-stone-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(62,44,44,0.08)] backdrop-blur lg:hidden">
        <p className="font-display text-2xl font-semibold text-rose-brand-ink">{formatPrice(precio * quantity)}</p>
        <Boton onClick={agregar} disabled={deshabilitado} className="ml-auto flex-1 !px-4">
          {textoBoton}
        </Boton>
      </div>
    </div>
  )
}
