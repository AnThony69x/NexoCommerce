import IconoVivo from '../ui-tienda/IconoAnimado'
import Insignia from '../ui-tienda/Insignia'
import { HandHeartIcon } from '../icons/hand-heart'
import { PartyPopperIcon } from '../icons/party-popper'
import { TruckIcon } from '../icons/truck'
import { CreditCardIcon } from '../icons/credit-card'

type BeneficioProps = {
  icono: React.ReactNode
  titulo: string
  descripcion: string
}

function Beneficio({ icono, titulo, descripcion }: BeneficioProps) {
  return (
    <li className="group flex flex-col items-center gap-4 rounded-3xl border border-white/70 bg-white/70 p-6 text-center shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-xl hover:shadow-brown/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-8">
      <span
        aria-hidden="true"
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose-brand-dark ring-8 ring-rose-soft/50 transition-colors duration-300 group-hover:bg-rose-brand-dark group-hover:text-white group-hover:ring-rose-brand-dark/15"
      >
        {icono}
      </span>
      <div>
        <h3 className="font-display text-xl font-semibold text-brown">{titulo}</h3>
        <p className="mt-2 text-base leading-7 text-brown-soft">{descripcion}</p>
      </div>
    </li>
  )
}

const ICONO_HECHO_MANO = <IconoVivo Icono={HandHeartIcon} size={30} />

const ICONO_REGALO = <IconoVivo Icono={PartyPopperIcon} size={30} />

const ICONO_ENVIO = <IconoVivo Icono={TruckIcon} size={30} />

const ICONO_PAGO = <IconoVivo Icono={CreditCardIcon} size={30} />

export default function BenefitsSection() {
  return (
    <section aria-labelledby="beneficios-titulo" className="relative overflow-hidden bg-sage px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      {/* Destellos de fondo, solo decorativos. */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-rose-soft/60 blur-3xl" />

      <div className="relative mx-auto w-full max-w-[90rem]">
        <div className="mx-auto max-w-3xl text-center">
          <Insignia tamano="etiqueta">Por qué elegirnos</Insignia>
          <h2 id="beneficios-titulo" className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance text-brown sm:text-4xl">
            Hechos con cariño, entregados con cuidado
          </h2>
        </div>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          <Beneficio
            icono={ICONO_HECHO_MANO}
            titulo="Hecho a mano"
            descripcion="Cada pieza se elabora con dedicación artesanal."
          />
          <Beneficio
            icono={ICONO_REGALO}
            titulo="Pedidos personalizados"
            descripcion="Adaptamos diseños a tu ocasión y mensaje."
          />
          <Beneficio
            icono={ICONO_ENVIO}
            titulo="Envíos a todo el país"
            descripcion="Coordinamos la entrega para que llegue a tiempo."
          />
          <Beneficio
            icono={ICONO_PAGO}
            titulo="Pagos seguros"
            descripcion="Paga con tarjeta o transferencia con confianza."
          />
        </ul>
      </div>
    </section>
  )
}
