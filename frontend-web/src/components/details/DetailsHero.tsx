import BackButton from '../common/BackButton'

export default function DetailsHero() {
  return (
    <section className="flex flex-col items-start gap-2 border-b border-stone-200 bg-stone-50 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <BackButton fallback="/" />
      <h1 className="text-3xl font-semibold leading-tight tracking-tight text-stone-800 sm:text-4xl">
        Detalles personalizados
      </h1>
    </section>
  )
}
