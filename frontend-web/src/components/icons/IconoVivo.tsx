import { useEffect, useRef } from 'react'
import type { ForwardRefExoticComponent, RefAttributes } from 'react'

type Animable = { startAnimation: () => void; stopAnimation: () => void }
type IconoAnimado = ForwardRefExoticComponent<
  { size?: number; className?: string } & RefAttributes<Animable>
>

// Anima el icono al pasar el mouse o enfocar el enlace/boton que lo contiene (si no hay, su padre).
export default function IconoVivo({
  Icono,
  size = 20,
  className,
}: {
  Icono: IconoAnimado
  size?: number
  className?: string
}) {
  const icono = useRef<Animable>(null)
  const raiz = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = raiz.current
    const objetivo = el?.closest('a,button') ?? el?.parentElement
    if (!objetivo) return
    const iniciar = () => icono.current?.startAnimation()
    const detener = () => icono.current?.stopAnimation()
    const eventos = [
      ['mouseenter', iniciar],
      ['focusin', iniciar],
      ['mouseleave', detener],
      ['focusout', detener],
    ] as const
    eventos.forEach(([e, f]) => objetivo.addEventListener(e, f))
    return () => eventos.forEach(([e, f]) => objetivo.removeEventListener(e, f))
  }, [])

  return (
    <span ref={raiz} aria-hidden="true" className="inline-flex shrink-0">
      <Icono ref={icono} size={size} className={className} />
    </span>
  )
}
