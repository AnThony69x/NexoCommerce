import { useLocation, useNavigate } from 'react-router-dom'
import { hayEntradaPreviaSpa } from '../../utils/historialSpa'
import IconoVivo from '../icons/IconoVivo'
import { ArrowLeftIcon } from '../icons/arrow-left'

type BackButtonProps = {
  fallback?: string
}

/**
 * Enlace "← Volver" discreto, pensado para integrarse dentro del encabezado
 * de una página (hero, cabecera de sección) sin caja ni bordes: no compite
 * con el contenido ni ocupa una franja propia.
 */
export default function BackButton({ fallback = '/' }: BackButtonProps) {
  const navigate = useNavigate()
  const location = useLocation()

  function handleBack() {
    // Solo retrocede si hay una entrada previa del SPA; si la app se abrió
    // directamente en esta ruta (o desde un enlace externo), usar el
    // fallback en vez de navigate(-1), que saldría de la aplicación.
    if (hayEntradaPreviaSpa(location.key)) {
      navigate(-1)
      return
    }

    navigate(fallback)
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className="group inline-flex items-center gap-1.5 rounded text-sm font-medium text-brown-soft transition-colors hover:text-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40"
    >
      <IconoVivo Icono={ArrowLeftIcon} size={16} />
      Volver
    </button>
  )
}
