import { useEffect, useRef } from 'react'
import type { ForwardRefExoticComponent, RefAttributes } from 'react'

type Animable = { startAnimation: () => void; stopAnimation: () => void }
type IconoLucide = ForwardRefExoticComponent<
  { size?: number; className?: string } & RefAttributes<Animable>
>

/** Cada cuánto se repite la animación sola (ms): base más un poco al azar para que no se muevan todos a la vez. */
const PAUSA_BASE = 4500
const PAUSA_AZAR = 3500
/** Cuánto dura un ciclo de animación antes de volver al reposo (ms). */
const DURACION = 1400

/**
 * Icono animado de la tienda. Se mueve **solo**, de forma periódica y suave, sin necesidad
 * de pasar el cursor; además reacciona al hover/foco del enlace o botón que lo contiene.
 *
 * Cuidados: solo anima mientras está visible en pantalla y con la pestaña activa, y no anima
 * nunca si el sistema pide reducir el movimiento (`prefers-reduced-motion`).
 * Pasa `continuo={false}` para dejar solo la reacción al hover/foco.
 */
export default function IconoAnimado({
  Icono,
  size = 20,
  className,
  continuo = true,
}: {
  Icono: IconoLucide
  size?: number
  className?: string
  continuo?: boolean
}) {
  const icono = useRef<Animable>(null)
  const raiz = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    // Sin soporte (p. ej. jsdom en las pruebas o navegadores muy antiguos) no se anima: el icono queda estático.
    if (typeof window.matchMedia !== 'function' || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const objetivo = el.closest('a,button') ?? el.parentElement
    let encima = false
    let visible = true
    const temporizadores = new Set<ReturnType<typeof setTimeout>>()

    const iniciar = () => icono.current?.startAnimation()
    const detener = () => icono.current?.stopAnimation()
    const entrar = () => {
      encima = true
      iniciar()
    }
    const salir = () => {
      encima = false
      detener()
    }

    const eventos = [
      ['mouseenter', entrar],
      ['focusin', entrar],
      ['mouseleave', salir],
      ['focusout', salir],
    ] as const
    if (objetivo) eventos.forEach(([e, f]) => objetivo.addEventListener(e, f))

    let observador: IntersectionObserver | undefined
    if (continuo) {
      observador = new IntersectionObserver(([entrada]) => {
        visible = entrada.isIntersecting
      })
      observador.observe(el)

      const programar = (espera: number) => {
        const t = setTimeout(() => {
          temporizadores.delete(t)
          if (visible && !document.hidden && !encima) {
            iniciar()
            const parar = setTimeout(() => {
              temporizadores.delete(parar)
              if (!encima) detener()
            }, DURACION)
            temporizadores.add(parar)
          }
          programar(PAUSA_BASE + Math.random() * PAUSA_AZAR)
        }, espera)
        temporizadores.add(t)
      }
      programar(500 + Math.random() * 2500)
    }

    return () => {
      if (objetivo) eventos.forEach(([e, f]) => objetivo.removeEventListener(e, f))
      observador?.disconnect()
      temporizadores.forEach(clearTimeout)
    }
  }, [continuo])

  return (
    <span ref={raiz} aria-hidden="true" className="inline-flex shrink-0">
      <Icono ref={icono} size={size} className={className} />
    </span>
  )
}
