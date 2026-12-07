type AdminStatusBadgeProps = {
  estado: string
  etiqueta?: string
}

function clasePorEstado(estado: string): string {
  switch (estado) {
    case 'ACTIVO':
    case 'APROBADO':
    case 'ENTREGADO':
    case 'ADMIN':
      return 'bg-emerald-100 text-emerald-800'
    case 'PENDIENTE':
      return 'bg-amber-100 text-amber-800'
    case 'EN_PREPARACION':
      return 'bg-sky-100 text-sky-800'
    case 'LISTO':
      return 'bg-violet-100 text-violet-800'
    case 'RECHAZADO':
    case 'INACTIVO':
      return 'bg-rose-100 text-rose-800'
    case 'CLIENTE':
      return 'bg-stone-200 text-stone-700'
    default:
      return 'bg-stone-200 text-stone-700'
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
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${clasePorEstado(estado)}`}
    >
      {etiqueta ?? etiquetaLegible(estado)}
    </span>
  )
}
