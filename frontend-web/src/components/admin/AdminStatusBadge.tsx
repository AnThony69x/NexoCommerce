type AdminStatusBadgeProps = {
  estado: string
  etiqueta?: string
}

function clasePorEstado(estado: string): { clase: string; punto: string } {
  switch (estado) {
    case 'ACTIVO':
    case 'APROBADO':
    case 'ENTREGADO':
    case 'ADMIN':
      return { clase: 'bg-emerald-100 text-emerald-800', punto: 'bg-emerald-600' }
    case 'PENDIENTE':
      return { clase: 'bg-amber-100 text-amber-800', punto: 'bg-amber-600' }
    case 'EN_PREPARACION':
      return { clase: 'bg-sky-100 text-sky-800', punto: 'bg-sky-600' }
    case 'LISTO':
      return { clase: 'bg-violet-100 text-violet-800', punto: 'bg-violet-600' }
    case 'RECHAZADO':
    case 'INACTIVO':
      return { clase: 'bg-rose-100 text-rose-800', punto: 'bg-rose-600' }
    case 'CLIENTE':
      return { clase: 'bg-stone-200 text-stone-700', punto: 'bg-stone-500' }
    default:
      return { clase: 'bg-stone-200 text-stone-700', punto: 'bg-stone-500' }
  }
}

const ETIQUETAS: Record<string, string> = { EN_PREPARACION: 'En preparación' }

/** Texto legible de un estado del servidor: «EN_PREPARACION» pasa a «En preparación». */
function etiquetaLegible(estado: string): string {
  if (ETIQUETAS[estado]) return ETIQUETAS[estado]
  const texto = estado.replaceAll('_', ' ').toLowerCase()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export default function AdminStatusBadge({ estado, etiqueta }: AdminStatusBadgeProps) {
  const { clase, punto } = clasePorEstado(estado)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${clase}`}>
      {/* El punto refuerza el color con una forma: el estado no depende solo del tono. */}
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${punto}`} />
      {etiqueta ?? etiquetaLegible(estado)}
    </span>
  )
}
