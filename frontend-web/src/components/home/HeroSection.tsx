import { motion, useReducedMotion } from 'motion/react'
import { useMemo } from 'react'
import logo from '../../assets/logo.png'
import type { Product } from '../../types/product'
import { ArrowRightIcon } from '../icons/arrow-right'
import { CreditCardIcon } from '../icons/credit-card'
import { TruckIcon } from '../icons/truck'
import Boton from '../ui-tienda/Boton'
import IconoVivo from '../ui-tienda/IconoAnimado'
import HeroCarrusel, { HeroCarruselEsqueleto, type Diapositiva } from './HeroCarrusel'

const MAXIMO_DIAPOSITIVAS = 5

/** Panel de marca: se muestra cuando todavía no hay ninguna foto de producto para la portada. */
function PortadaDeMarca() {
  return (
    <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-3xl bg-rose-soft sm:aspect-[5/4]">
      <div aria-hidden="true" className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-cream/70" />
      <div aria-hidden="true" className="absolute -bottom-16 -right-12 h-64 w-64 rounded-full bg-sage/60" />
      <img src={logo} alt="" width={256} height={256} className="relative h-40 w-40 sm:h-52 sm:w-52" />
    </div>
  )
}

/** Hasta 5 productos con foto, sin repetir la misma imagen: con más fotos en el catálogo, entran solas. */
function aDiapositivas(productos: Product[]): Diapositiva[] {
  const vistas = new Set<string>()
  const resultado: Diapositiva[] = []
  for (const p of productos) {
    if (!p.imagen || vistas.has(p.imagen)) continue
    vistas.add(p.imagen)
    resultado.push({ id: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, categoria: p.categoria.nombre })
    if (resultado.length === MAXIMO_DIAPOSITIVAS) break
  }
  return resultado
}

const contenedor = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } }
const elemento = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as const } },
}

export default function HeroSection({ productos, cargando }: { productos: Product[]; cargando: boolean }) {
  const sinMovimiento = useReducedMotion()
  const diapositivas = useMemo(() => aDiapositivas(productos), [productos])

  return (
    <section className="relative overflow-hidden bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-rose-soft/70 blur-3xl" />
      <div className="relative mx-auto grid w-full max-w-[90rem] items-center gap-12 lg:min-h-[640px] lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <motion.div variants={contenedor} initial={sinMovimiento ? false : 'hidden'} animate="visible">
          <motion.p
            variants={elemento}
            className="mb-6 inline-block rounded-full bg-rose-soft px-4 py-2 text-sm font-semibold uppercase tracking-[0.16em] text-rose-brand-ink"
          >
            Colección de repostería aesca
          </motion.p>
          <motion.h1
            variants={elemento}
            style={{ fontSize: 'clamp(2.5rem, 1.3rem + 3vw, 4.25rem)' }}
            className="max-w-2xl text-pretty font-display font-semibold leading-[1.05] tracking-tight text-brown"
          >
            Momentos dulces, hechos especialmente{' '}
            <span className="italic text-rose-brand-dark">para ti.</span>
          </motion.h1>
          <motion.p variants={elemento} className="mt-6 max-w-xl text-lg leading-8 text-brown-soft lg:text-xl lg:leading-9">
            Repostería artesanal, regalos personalizados y detalles pensados para celebrar con intención.
          </motion.p>
          <motion.div variants={elemento} className="mt-9 flex flex-wrap gap-4">
            <Boton to="/reposteria" tamano="lg" animado>
              Explorar repostería
              <IconoVivo Icono={ArrowRightIcon} size={18} />
            </Boton>
            <Boton to="/detalles" tamano="lg" variante="secundario" animado>
              Personalizar el mío
            </Boton>
          </motion.div>
          <motion.ul variants={elemento} className="mt-10 flex flex-col gap-3 text-base text-brown-soft sm:flex-row sm:flex-wrap sm:gap-x-8">
            <li className="inline-flex items-center gap-2.5">
              <IconoVivo Icono={CreditCardIcon} size={22} className="text-rose-brand-dark" />
              Pagos con tarjeta o transferencia
            </li>
            <li className="inline-flex items-center gap-2.5">
              <IconoVivo Icono={TruckIcon} size={22} className="text-rose-brand-dark" />
              Envíos a toda Ecuador
            </li>
          </motion.ul>
        </motion.div>

        <motion.div
          initial={sinMovimiento ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.2 }}
        >
          {cargando ? <HeroCarruselEsqueleto /> : diapositivas.length > 0 ? <HeroCarrusel diapositivas={diapositivas} /> : <PortadaDeMarca />}
        </motion.div>
      </div>
    </section>
  )
}
