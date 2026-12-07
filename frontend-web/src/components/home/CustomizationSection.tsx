import { ArrowRightIcon } from '../icons/arrow-right'
import { HandHeartIcon } from '../icons/hand-heart'
import IconoVivo from '../ui-tienda/IconoAnimado'
import Boton from '../ui-tienda/Boton'
import ImagenSuave from '../ui-tienda/ImagenSuave'

const PASOS = [
  { titulo: 'Elige tu detalle', texto: 'Cajas, kits, tazas, bolsas y más.' },
  { titulo: 'Cuéntanos tu idea', texto: 'Colores, nombres, mensajes y empaque.' },
  { titulo: 'Nosotros lo preparamos', texto: 'Desde el diseño hasta la entrega.' },
]

export default function CustomizationSection({ imagen }: { imagen?: string }) {
  return (
    <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="mx-auto w-full max-w-[90rem] grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <div aria-hidden="true" className="absolute -bottom-4 -left-4 h-full w-full rounded-3xl bg-rose-soft" />
          {imagen ? (
            <ImagenSuave
              loading="lazy"
              decoding="async"
              src={imagen}
              alt=""
              width={800}
              height={600}
              className="relative aspect-[4/3] w-full rounded-3xl object-cover shadow-md"
            />
          ) : (
            <div className="relative flex aspect-[4/3] w-full items-center justify-center rounded-3xl bg-gradient-to-br from-rose-soft via-cream-rose to-sage text-rose-brand-dark">
              <IconoVivo Icono={HandHeartIcon} size={88} />
            </div>
          )}
        </div>

        <div className="max-w-xl">
          <p className="mb-4 inline-block rounded-full bg-rose-soft px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
            Taller a medida
          </p>
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-brown sm:text-4xl">
            Personalizamos cada pieza para contar{' '}
            <span className="italic text-rose-brand-dark">tu historia.</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-brown-soft">
            Elige colores, nombres, mensajes y empaques. Nuestro equipo lo
            prepara desde la idea hasta la entrega.
          </p>

          <ol className="mt-6 space-y-4">
            {PASOS.map((paso, i) => (
              <li key={paso.titulo} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-brand-dark text-sm font-semibold text-white"
                >
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-brown">{paso.titulo}</p>
                  <p className="text-sm text-brown-soft">{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>

          <Boton to="/detalles" className="mt-8">
            Conocer el taller
            <IconoVivo Icono={ArrowRightIcon} size={16} />
          </Boton>
        </div>
      </div>
    </section>
  )
}
