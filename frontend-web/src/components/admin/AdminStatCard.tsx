import type { TonoAdmin, IconoAdmin } from '../../data/adminSecciones'
import IconoAnimado from '../ui-tienda/IconoAnimado'

type AdminStatCardProps = {
  etiqueta: string
  valor: string
  detalle?: string
  /** Icono y color del área. Sin ellos la tarjeta se ve como siempre. */
  Icono?: IconoAdmin
  tono?: TonoAdmin
  /** Cifra en cero: se apaga el color para que lo que requiere atención destaque. */
  apagado?: boolean
}

export default function AdminStatCard({
  etiqueta,
  valor,
  detalle,
  Icono,
  tono,
  apagado = false,
}: AdminStatCardProps) {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${apagado ? 'bg-stone-300' : tono ? tono.barra : 'bg-gradient-to-b from-rose-600 to-amber-500'}`}
      />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-stone-700">
          {etiqueta}
        </p>
        {Icono && tono && (
          <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${apagado ? 'bg-stone-100 text-stone-500' : tono.icono}`}>
            <IconoAnimado Icono={Icono} size={22} />
          </span>
        )}
      </div>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${apagado ? 'text-stone-500' : tono ? tono.texto : 'text-stone-900'}`}>{valor}</p>
      {detalle && <p className="mt-1 text-xs text-stone-500">{detalle}</p>}
    </div>
  )
}
