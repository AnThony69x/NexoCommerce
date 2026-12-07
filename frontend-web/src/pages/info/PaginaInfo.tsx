import BackButton from '../../components/common/BackButton'
import { PAGINAS_INFO } from './contenidoInfo'

export default function PaginaInfo({ clave }: { clave: keyof typeof PAGINAS_INFO }) {
  const pagina = PAGINAS_INFO[clave]
  return (
    <main className="min-h-[calc(100vh-17rem)] bg-stone-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <BackButton fallback="/" />
        <article className="rounded-xl border border-stone-200 bg-white p-6 sm:p-10">
          <h1 className="text-3xl font-semibold text-stone-800">{pagina.titulo}</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">{pagina.intro}</p>
          <div className="mt-8 space-y-6">
            {pagina.secciones.map((s) => (
              <section key={s.titulo}>
                <h2 className="text-base font-semibold text-stone-800">{s.titulo}</h2>
                {s.parrafos.map((p) => (
                  <p key={p} className="mt-2 text-sm leading-6 text-stone-600">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  )
}
