import BackButton from '../../components/common/BackButton'
import TarjetaSuperficie from '../../components/ui-tienda/TarjetaSuperficie'
import TituloPagina from '../../components/ui-tienda/TituloPagina'
import { PAGINAS_INFO } from './contenidoInfo'

export default function PaginaInfo({ clave }: { clave: keyof typeof PAGINAS_INFO }) {
  const pagina = PAGINAS_INFO[clave]
  return (
    <main className="min-h-[calc(100vh-17rem)] bg-stone-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <BackButton fallback="/" />
        <TarjetaSuperficie como="article" className="sm:!p-10">
          <TituloPagina>{pagina.titulo}</TituloPagina>
          <p className="mt-3 text-base leading-7 text-brown-soft">{pagina.intro}</p>
          <div className="mt-8 space-y-8">
            {pagina.secciones.map((s) => (
              <section key={s.titulo}>
                <h2 className="font-display text-xl font-semibold text-brown">{s.titulo}</h2>
                {s.parrafos.map((p) => (
                  <p key={p} className="mt-2 text-base leading-7 text-brown-soft">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </TarjetaSuperficie>
      </div>
    </main>
  )
}
