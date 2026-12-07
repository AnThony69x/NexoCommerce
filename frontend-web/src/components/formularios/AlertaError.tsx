import { useEffect, useRef } from 'react'

type Props = {
  titulo?: string
  mensaje: string
  /** Lista de problemas concretos (por ejemplo los errores del servidor que no tienen campo). */
  errores?: string[]
  onReintentar?: () => void
  textoReintentar?: string
  /** Lleva el foco al aviso cuando aparece (úsalo tras enviar un formulario). */
  enfocar?: boolean
  className?: string
}

/** Aviso de error para la parte superior de un formulario o de una sección. */
export default function AlertaError({
  titulo = 'No pudimos completar la acción',
  mensaje,
  errores = [],
  onReintentar,
  textoReintentar = 'Intentar de nuevo',
  enfocar = false,
  className = '',
}: Props) {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (enfocar) raiz.current?.focus()
  }, [enfocar, mensaje])

  return (
    <div
      ref={raiz}
      role="alert"
      tabIndex={-1}
      className={`rounded-xl border border-rose-700/30 bg-rose-50 p-4 text-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700/40 ${className}`.trim()}
    >
      <p className="font-semibold">{titulo}</p>
      <p className="mt-1 text-sm">{mensaje}</p>
      {errores.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {[...new Set(errores)].map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      {onReintentar && (
        <button
          type="button"
          onClick={onReintentar}
          className="mt-3 inline-flex min-h-10 items-center rounded-full border border-rose-700 px-4 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700/40"
        >
          {textoReintentar}
        </button>
      )}
    </div>
  )
}
