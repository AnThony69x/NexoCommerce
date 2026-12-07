import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import logo from '../../assets/logo.png'
import type { Product } from '../../types/product'
import { formatPrice } from '../../utils/formatPrice'
import { ArrowRightIcon } from '../icons/arrow-right'
import { CreditCardIcon } from '../icons/credit-card'
import IconoVivo from '../ui-tienda/IconoAnimado'
import { TruckIcon } from '../icons/truck'
import Boton from '../ui-tienda/Boton'

/** Panel de marca: se muestra cuando todavía no hay una foto de producto para la portada. */
function PortadaDeMarca() {
  return (
    <div className="relative flex aspect-[5/4] w-full items-center justify-center overflow-hidden rounded-3xl bg-rose-soft">
      <div aria-hidden="true" className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-cream/70" />
      <div aria-hidden="true" className="absolute -bottom-16 -right-12 h-64 w-64 rounded-full bg-sage/60" />
      <img src={logo} alt="" width={256} height={256} className="relative h-40 w-40 sm:h-52 sm:w-52" />
    </div>
  )
}

export default function HeroSection({ producto }: { producto?: Product }) {
  const sinMovimiento = useReducedMotion()
  const entrada = sinMovimiento
    ? {}
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: 'easeOut' as const } }

  return (
    <section className="relative overflow-hidden bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-rose-soft/70 blur-3xl" />
      <div className="relative mx-auto grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <motion.div {...entrada}>
          <p className="mb-5 inline-block rounded-full bg-rose-soft px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
            Colección de repostería aesca
          </p>
          <h1 className="max-w-xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-brown sm:text-5xl lg:text-6xl">
            Momentos dulces, hechos especialmente{' '}
            <span className="italic text-rose-brand-dark">para ti.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-brown-soft sm:text-lg sm:leading-8">
            Repostería artesanal, regalos personalizados y detalles pensados
            para celebrar con intención.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Boton to="/reposteria">
              Explorar repostería
              <IconoVivo Icono={ArrowRightIcon} size={16} />
            </Boton>
            <Boton to="/detalles" variante="secundario">
              Personalizar el mío
            </Boton>
          </div>
          <ul className="mt-8 flex flex-col gap-2 text-sm text-brown-soft sm:flex-row sm:flex-wrap sm:gap-x-6">
            <li className="inline-flex items-center gap-2">
              <IconoVivo Icono={CreditCardIcon} size={18} className="text-rose-brand-dark" />
              Pagos con tarjeta o transferencia
            </li>
            <li className="inline-flex items-center gap-2">
              <IconoVivo Icono={TruckIcon} size={18} className="text-rose-brand-dark" />
              Envíos a toda Ecuador
            </li>
          </ul>
        </motion.div>

        <motion.div {...entrada} transition={sinMovimiento ? undefined : { duration: 0.5, ease: 'easeOut', delay: 0.1 }}>
          {producto?.imagen ? (
            <Link to={`/productos/${producto.id}`} className="group relative block">
              <img
                src={producto.imagen}
                alt=""
                width={800}
                height={640}
                fetchPriority="high"
                decoding="async"
                className="aspect-[5/4] w-full rounded-3xl object-cover shadow-md transition-transform duration-500 group-hover:scale-[1.01]"
              />
              <div className="absolute bottom-5 left-5 max-w-[80%] rounded-2xl bg-white/95 px-5 py-4 shadow-md backdrop-blur-sm">
                <p className="font-display text-lg font-semibold leading-tight text-brown">
                  {producto.nombre}
                </p>
                <p className="mt-1 text-sm text-brown-soft">Desde {formatPrice(producto.precio)}</p>
              </div>
            </Link>
          ) : (
            <PortadaDeMarca />
          )}
        </motion.div>
      </div>
    </section>
  )
}
