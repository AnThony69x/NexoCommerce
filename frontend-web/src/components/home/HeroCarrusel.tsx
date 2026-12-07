import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../../utils/formatPrice'
import { ArrowRightIcon } from '../icons/arrow-right'
import { ChevronLeftIcon } from '../icons/chevron-left'
import { ChevronRightIcon } from '../icons/chevron-right'
import { PauseIcon } from '../icons/pause'
import { PlayIcon } from '../icons/play'
import Esqueleto from '../ui-tienda/Esqueleto'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import ImagenSuave from '../ui-tienda/ImagenSuave'

export type Diapositiva = {
  id: number
  nombre: string
  precio: number
  imagen: string
  categoria: string
}

/** Milisegundos que dura cada diapositiva cuando avanza sola. */
const DURACION = 6000

const MARCO = 'relative aspect-[4/3] w-full overflow-hidden rounded-3xl sm:aspect-[5/4] max-h-[min(70vh,720px)]'

const BOTON_CONTROL =
  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-300 bg-white text-brown transition-colors hover:border-rose-brand hover:text-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50'

/**
 * Carrusel de la portada: fundido cruzado con zoom lento, tarjeta del producto, flechas, puntos con
 * progreso, pausa, deslizar con el dedo y teclado. Avanza solo, pero se detiene con el mouse encima,
 * con foco dentro, con la pestaña oculta, fuera de pantalla o si el sistema pide menos movimiento.
 */
export default function HeroCarrusel({ diapositivas }: { diapositivas: Diapositiva[] }) {
  const sinMovimiento = useReducedMotion()
  const total = diapositivas.length
  const [indice, setIndice] = useState(0)
  const [pausaUsuario, setPausaUsuario] = useState(false)
  const [encima, setEncima] = useState(false)
  const [conFoco, setConFoco] = useState(false)
  const [visible, setVisible] = useState(true)
  const [pestanaOculta, setPestanaOculta] = useState(false)
  const [anunciar, setAnunciar] = useState(false)
  const region = useRef<HTMLDivElement>(null)

  const ir = useCallback((destino: number) => setIndice(((destino % total) + total) % total), [total])
  const siguiente = useCallback(() => ir(indice + 1), [ir, indice])
  const anterior = useCallback(() => ir(indice - 1), [ir, indice])

  const avanzando = total > 1 && !sinMovimiento && !pausaUsuario && !encima && !conFoco && visible && !pestanaOculta

  useEffect(() => {
    if (!avanzando) return
    const temporizador = setTimeout(siguiente, DURACION)
    return () => clearTimeout(temporizador)
  }, [avanzando, siguiente])

  useEffect(() => {
    const el = region.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(([entrada]) => setVisible(entrada.isIntersecting), { threshold: 0.25 })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    const alCambiar = () => setPestanaOculta(document.hidden)
    document.addEventListener('visibilitychange', alCambiar)
    return () => document.removeEventListener('visibilitychange', alCambiar)
  }, [])

  function usar(accion: () => void) {
    setAnunciar(true)
    accion()
  }

  function alPulsarTecla(event: React.KeyboardEvent) {
    if (event.key === 'ArrowRight') usar(siguiente)
    else if (event.key === 'ArrowLeft') usar(anterior)
  }

  return (
    <div
      ref={region}
      role="region"
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setConFoco(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setConFoco(false)
      }}
      onKeyDown={alPulsarTecla}
    >
      <motion.div
        className={`${MARCO} bg-rose-soft shadow-md`}
        drag={total > 1 ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        onDragEnd={(_, info) => {
          if (info.offset.x < -60) usar(siguiente)
          else if (info.offset.x > 60) usar(anterior)
        }}
      >
        <div aria-live={avanzando || !anunciar ? 'off' : 'polite'}>
          {diapositivas.map((d, i) => {
            const activa = i === indice
            return (
              <motion.div
                key={d.id}
                role="group"
                aria-roledescription="diapositiva"
                aria-label={`${i + 1} de ${total}`}
                aria-hidden={!activa}
                inert={!activa}
                className="absolute inset-0"
                initial={false}
                animate={{ opacity: activa ? 1 : 0 }}
                transition={{ duration: sinMovimiento ? 0 : 0.9, ease: 'easeInOut' }}
              >
                <Link to={`/productos/${d.id}`} className="group block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-brand">
                  <motion.div
                    className="h-full w-full"
                    initial={false}
                    animate={
                      activa && !sinMovimiento
                        ? { scale: 1.08, transition: { duration: (DURACION + 1500) / 1000, ease: 'linear' } }
                        : { scale: 1, transition: { duration: 0.9 } }
                    }
                  >
                    <ImagenSuave
                      src={d.imagen}
                      alt=""
                      width={800}
                      height={640}
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      envoltura="h-full w-full"
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                  <motion.div
                    className="absolute bottom-4 left-4 right-4 max-w-sm rounded-2xl bg-white/95 px-5 py-4 shadow-md backdrop-blur-sm sm:bottom-6 sm:left-6"
                    initial={false}
                    animate={activa ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                    transition={{ duration: sinMovimiento ? 0 : 0.5, delay: activa && !sinMovimiento ? 0.35 : 0 }}
                  >
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-brown-soft">{d.categoria}</p>
                    <p className="mt-1 font-display text-lg font-semibold leading-tight text-brown sm:text-xl">{d.nombre}</p>
                    <p className="mt-1 flex items-center justify-between gap-3 text-sm text-brown-soft">
                      <span>
                        Desde <span className="text-base font-semibold text-rose-brand-ink">{formatPrice(d.precio)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-rose-brand-dark">
                        Ver producto
                        <IconoAnimado Icono={ArrowRightIcon} size={16} />
                      </span>
                    </p>
                  </motion.div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {total > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="group" aria-label="Elegir diapositiva">
            {diapositivas.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={() => usar(() => ir(i))}
                aria-label={`Ir a la diapositiva ${i + 1}: ${d.nombre}`}
                aria-current={i === indice}
                className="group relative flex h-6 items-center focus-visible:outline-none"
              >
                <span
                  className={`relative block h-1.5 overflow-hidden rounded-full bg-stone-300 transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-rose-brand/60 ${
                    i === indice ? 'w-10' : 'w-4 group-hover:bg-stone-400'
                  }`}
                >
                  {i === indice &&
                    (avanzando ? (
                      <motion.span
                        key={`progreso-${indice}`}
                        className="absolute inset-y-0 left-0 rounded-full bg-rose-brand-dark"
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: DURACION / 1000, ease: 'linear' }}
                      />
                    ) : (
                      <span className="absolute inset-0 rounded-full bg-rose-brand-dark" />
                    ))}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!sinMovimiento && (
              <button
                type="button"
                onClick={() => setPausaUsuario((p) => !p)}
                aria-label={pausaUsuario ? 'Reanudar el carrusel' : 'Pausar el carrusel'}
                className={BOTON_CONTROL}
              >
                {pausaUsuario ? <IconoAnimado Icono={PlayIcon} size={18} continuo={false} /> : <IconoAnimado Icono={PauseIcon} size={18} continuo={false} />}
              </button>
            )}
            <button type="button" onClick={() => usar(anterior)} aria-label="Diapositiva anterior" className={BOTON_CONTROL}>
              <IconoAnimado Icono={ChevronLeftIcon} size={20} continuo={false} />
            </button>
            <button type="button" onClick={() => usar(siguiente)} aria-label="Diapositiva siguiente" className={BOTON_CONTROL}>
              <IconoAnimado Icono={ChevronRightIcon} size={20} continuo={false} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Marcador de espacio mientras llegan los productos: ocupa lo mismo que el carrusel para que la página no salte. */
export function HeroCarruselEsqueleto() {
  return (
    <div role="status" aria-label="Cargando productos destacados">
      <Esqueleto className={`${MARCO} rounded-3xl`} />
      <div className="mt-4 flex items-center justify-between">
        <Esqueleto className="h-3 w-24 rounded-full" />
        <Esqueleto className="h-10 w-32 rounded-full" />
      </div>
    </div>
  )
}
