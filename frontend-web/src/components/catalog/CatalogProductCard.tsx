import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Insignia from '../ui-tienda/Insignia'
import { STOCK_CARRITO_SIN_LIMITE } from '../../contexts/CartContext'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { formatPrice } from '../../utils/formatPrice'
import { imagenProducto } from '../../utils/imagenProducto'
import { ArrowRightIcon } from '../icons/arrow-right'
import { CartIcon } from '../icons/cart'
import { CheckIcon } from '../icons/check'
import IconoVivo from '../ui-tienda/IconoAnimado'
import ImagenSuave from '../ui-tienda/ImagenSuave'

const ICONO_CARRITO = <IconoVivo Icono={CartIcon} size={20} />
const ICONO_AGREGADO = <IconoVivo Icono={CheckIcon} size={20} />
const MS_AVISO = 1800

type CatalogProductCardProps = {
  id: number
  nombre: string
  /** Precio en number; el formato $18.00 se aplica solo al renderizar. */
  precio: number
  imagen: string | null
  categoría: string
  /** null = sin control de stock (nunca se marca agotado). */
  stock: number | null
  /** Etiqueta del maquetado: "Más pedido", "Personalizado", etc. */
  badge?: string
  personalizar?: boolean
}

export default function CatalogProductCard({
  id,
  nombre,
  precio,
  imagen,
  categoría,
  stock,
  badge,
  personalizar = false,
}: CatalogProductCardProps) {
  const { addItem, totalItems } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [agregado, setAgregado] = useState(false)
  // Unidades del carrito al pulsar: el aviso solo sale si el carrito realmente creció.
  const base = useRef<number | null>(null)
  const agotado = stock !== null && stock <= 0

  useEffect(() => {
    if (base.current === null || totalItems <= base.current) return
    base.current = null
    setAgregado(true)
    const temporizador = window.setTimeout(() => setAgregado(false), MS_AVISO)
    return () => window.clearTimeout(temporizador)
  }, [totalItems])

  function agregarAlCarrito(event: React.MouseEvent) {
    // El botón vive junto a los Links de la tarjeta: no debe navegar.
    event.preventDefault()
    event.stopPropagation()
    if (agotado) return
    // Sin sesión no hay carrito: se lleva al ingreso y se vuelve a esta misma página.
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }

    base.current = totalItems
    void addItem(
      {
        // El carrito trabaja con ids string: se convierte aquí.
        id: String(id),
        nombre,
        imagen: imagenProducto(imagen),
        precioUnitario: precio,
        categoría,
        stock: stock ?? STOCK_CARRITO_SIN_LIMITE,
      },
      1,
    )
  }

  return (
    <article className="group transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <Link
        to={`/productos/${id}`}
        className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2"
      >
        <div className="relative overflow-hidden rounded-2xl bg-cream-soft shadow-sm transition-shadow duration-300 group-hover:shadow-lg">
          <ImagenSuave
            loading="lazy"
            decoding="async"
            src={imagenProducto(imagen)}
            alt={nombre}
            width={800}
            height={800}
            className={`aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105 ${agotado ? 'opacity-70 saturate-50' : ''}`}
          />
          {badge && !agotado && (
            <Insignia tono={badge === 'Más pedido' ? 'rosa' : 'marron'} className="absolute left-3 top-3">
              {badge}
            </Insignia>
          )}
          {agotado && (
            <Insignia tono="oscuro" className="absolute left-3 top-3">
              Agotado
            </Insignia>
          )}
          {/* Segunda acción al pasar el mouse o enfocar con teclado: decorativa, el enlace ya cubre la imagen. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-gradient-to-t from-brown/80 to-transparent px-4 pb-4 pt-8 text-sm font-medium text-white transition-transform duration-300 group-focus-within:translate-y-0 group-hover:translate-y-0 motion-reduce:transition-none"
          >
            Ver detalle
            <ArrowRightIcon size={16} />
          </span>
        </div>
      </Link>

      <div className="mt-4 flex items-start justify-between gap-3">
        <Link to={`/productos/${id}`} className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-brown-soft">
            {categoría}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-brown">
            {nombre}
          </h3>
          <p className="mt-1 text-base font-semibold text-rose-brand-ink">{formatPrice(precio)}</p>
        </Link>

        {personalizar ? (
          <Link
            to={`/productos/${id}`}
            className="mt-5 inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-rose-brand/50 px-4 py-2 text-center text-sm font-medium text-rose-brand-dark transition-colors hover:bg-rose-brand-dark hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50"
          >
            Ver y personalizar
          </Link>
        ) : (
          <button
            type="button"
            onClick={agregarAlCarrito}
            disabled={agotado}
            aria-label={agregado ? `${nombre} agregado al carrito` : `Agregar ${nombre} al carrito`}
            className={`mt-5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none ${agregado ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-rose-brand/50 text-rose-brand hover:bg-rose-brand-dark hover:text-white'} focus-visible:ring-2 focus-visible:ring-rose-brand/50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-rose-brand`}
          >
            {agregado ? ICONO_AGREGADO : ICONO_CARRITO}
          </button>
        )}
        <span role="status" className="sr-only">
          {agregado ? `${nombre} agregado al carrito` : ''}
        </span>
      </div>
    </article>
  )
}
