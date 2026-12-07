import IconoVivo from '../ui-tienda/IconoAnimado'
import { ChevronLeftIcon } from '../icons/chevron-left'
import { ChevronRightIcon } from '../icons/chevron-right'
type CatalogPaginationProps = {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

const CLASE_CIRCULO =
  'flex h-10 w-10 items-center justify-center rounded-full border text-sm transition-colors'

export default function CatalogPagination({
  currentPage,
  totalPages,
  onPageChange,
}: CatalogPaginationProps) {
  if (totalPages <= 1) return null

  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  )

  return (
    <nav
      aria-label="Paginación del catálogo"
      className="flex items-center justify-center gap-2"
    >
      <button
        type="button"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Página anterior"
        className={`${CLASE_CIRCULO} border-stone-300 text-brown-soft hover:border-rose-brand hover:text-rose-brand-dark disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-brown-soft`}
      >
        <IconoVivo Icono={ChevronLeftIcon} size={16} />
      </button>

      {pageNumbers.map((page) => (
        <button
          key={page}
          type="button"
          aria-current={page === currentPage ? 'page' : undefined}
          aria-label={`Página ${page}`}
          onClick={() => onPageChange(page)}
          className={
            page === currentPage
              ? `${CLASE_CIRCULO} border-rose-brand-dark bg-rose-brand-dark font-medium text-white`
              : `${CLASE_CIRCULO} border-stone-300 text-brown-soft hover:border-rose-brand hover:text-rose-brand`
          }
        >
          {page}
        </button>
      ))}

      <button
        type="button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Página siguiente"
        className={`${CLASE_CIRCULO} border-stone-300 text-brown-soft hover:border-rose-brand hover:text-rose-brand-dark disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-brown-soft`}
      >
        <IconoVivo Icono={ChevronRightIcon} size={16} />
      </button>
    </nav>
  )
}
