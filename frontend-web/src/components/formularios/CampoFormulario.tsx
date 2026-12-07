import type { ReactNode } from 'react'

/** Atributos de accesibilidad que el control (input, select o textarea) debe recibir. */
export type PropsControl = {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  'aria-required': boolean | undefined
}

/** Clase común de los controles: mismo aspecto en la tienda y en el panel, y borde rojo si hay error. */
export const CLASE_CONTROL =
  'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-brown outline-none transition-colors placeholder:text-stone-400 focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30 aria-invalid:border-rose-700 aria-invalid:ring-2 aria-invalid:ring-rose-700/15 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:opacity-70'

type Props = {
  /** Identificador único del control; de él salen los ids de la ayuda y del error. */
  id: string
  etiqueta: string
  error?: string
  ayuda?: string
  obligatorio?: boolean
  className?: string
  /** Recibe los atributos de accesibilidad para ponerlos en el control: `{(p) => <input {...p} />}`. */
  children: (control: PropsControl) => ReactNode
}

/**
 * Campo de formulario: etiqueta + control + ayuda + error, con la accesibilidad resuelta.
 * El error aparece debajo del control, en texto (no solo color) y se anuncia con `role="alert"`.
 */
export default function CampoFormulario({ id, etiqueta, error, ayuda, obligatorio = false, className = '', children }: Props) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined
  const idError = error ? `${id}-error` : undefined
  const describedby = [idError, idAyuda].filter(Boolean).join(' ') || undefined

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={id} className="text-sm font-medium text-brown">
        {etiqueta}
        {obligatorio && (
          <>
            <span aria-hidden="true" className="ml-0.5 text-rose-700">
              *
            </span>
            <span className="sr-only"> (obligatorio)</span>
          </>
        )}
      </label>

      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedby,
        'aria-required': obligatorio || undefined,
      })}

      {ayuda && (
        <p id={idAyuda} className="text-sm text-brown-soft">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-rose-700">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-4 w-4 shrink-0">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-.75-11.5a.75.75 0 0 1 1.5 0v4a.75.75 0 0 1-1.5 0v-4ZM10 14.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
