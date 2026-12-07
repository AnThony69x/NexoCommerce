import type { ReactNode } from 'react'
import { useSeccionAdmin } from '../../hooks/useSeccionAdmin'
import IconoAnimado from '../ui-tienda/IconoAnimado'

type AdminEmptyStateProps = {
  titulo: string
  descripcion?: string
  accion?: ReactNode
}

export default function AdminEmptyState({
  titulo,
  descripcion,
  accion,
}: AdminEmptyStateProps) {
  const seccion = useSeccionAdmin()

  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center">
      {seccion && (
        <span aria-hidden="true" className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${seccion.tono.icono}`}>
          <IconoAnimado Icono={seccion.Icono} size={30} />
        </span>
      )}
      <p className="text-base font-semibold text-stone-800">{titulo}</p>
      {descripcion && (
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          {descripcion}
        </p>
      )}
      {accion && <div className="mt-4 flex justify-center">{accion}</div>}
    </div>
  )
}
