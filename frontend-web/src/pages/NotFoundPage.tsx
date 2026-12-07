import BackButton from '../components/common/BackButton'
import { SearchIcon } from '../components/icons/search'
import Boton from '../components/ui-tienda/Boton'
import EstadoVacio from '../components/ui-tienda/EstadoVacio'
import IconoAnimado from '../components/ui-tienda/IconoAnimado'

export default function NotFoundPage() {
  return (
    <main className="min-h-[calc(100vh-17rem)] bg-stone-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <BackButton fallback="/" />

        <EstadoVacio
          icono={<IconoAnimado Icono={SearchIcon} size={40} />}
          titulo="Página no encontrada"
          texto="La ruta que intentas visitar no existe o fue movida. Revisa la dirección o vuelve a un lugar seguro."
          acciones={
            <>
              <Boton to="/" tamano="lg" animado>
                Volver al inicio
              </Boton>
              <Boton to="/catalogo" tamano="lg" variante="secundario">
                Ir al catálogo
              </Boton>
            </>
          }
        />
      </div>
    </main>
  )
}
