import { SearchIcon } from '../icons/search'
import { BUSQUEDA_MAX } from '../../utils/validaciones'
import IconoAnimado from '../ui-tienda/IconoAnimado'

type CatalogSearchProps = {
  searchTerm: string
  onSearchChange: (value: string) => void
}

export default function CatalogSearch({
  searchTerm,
  onSearchChange,
}: CatalogSearchProps) {
  return (
    <div className="flex-1">
      <label
        htmlFor="buscador-catalogo"
        className="block text-sm font-semibold uppercase tracking-[0.14em] text-brown-soft"
      >
        Buscar en la tienda
      </label>
      <div className="relative mt-2">
        <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brown-soft">
          <IconoAnimado Icono={SearchIcon} size={20} continuo={false} />
        </span>
        <input
          id="buscador-catalogo"
          type="search"
          placeholder="Busca tortas, regalos o sublimación…"
          aria-label="Buscar en la tienda"
          value={searchTerm}
          maxLength={BUSQUEDA_MAX}
          onChange={(event) => onSearchChange(event.target.value)}
          className="min-h-12 w-full rounded-xl border border-stone-300 bg-white py-3 pl-12 pr-4 text-base text-brown outline-none transition-colors placeholder:text-brown-soft/70 focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30"
        />
      </div>
    </div>
  )
}
