import type { ReactNode } from 'react'
import { useSeccionAdmin } from '../../hooks/useSeccionAdmin'
import IconoAnimado from '../ui-tienda/IconoAnimado'

type AdminSectionHeaderProps = {
  titulo: string
  descripcion?: string
  accion?: ReactNode
}

export default function AdminSectionHeader({
  titulo,
  descripcion,
  accion,
}: AdminSectionHeaderProps) {
  // El icono y el color salen de la ruta: toda pantalla del panel los hereda sin pasarlos.
  const seccion = useSeccionAdmin()

  return (
    <section className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-4">
        {seccion && (
          <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${seccion.tono.icono}`}>
            <IconoAnimado Icono={seccion.Icono} size={26} />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-semibold text-stone-800">{titulo}</h1>
          {descripcion && (
            <p className="mt-1 max-w-2xl text-sm text-stone-600">{descripcion}</p>
          )}
        </div>
      </div>
      {accion && <div className="flex flex-wrap gap-2">{accion}</div>}
    </section>
  )
}
