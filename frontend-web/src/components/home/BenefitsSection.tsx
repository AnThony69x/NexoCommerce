import IconoVivo from '../ui-tienda/IconoAnimado'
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
    <li className="flex gap-4 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <span
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-rose-brand-dark shadow-sm"
      >
        {icono}
      </span>
      <div>
        <h3 className="text-base font-semibold text-brown">{titulo}</h3>
        <p className="mt-1 text-sm leading-6 text-brown-soft">{descripcion}</p>
      </div>
    </li>
  )
}

const ICONO_HECHO_MANO = <IconoVivo Icono={HandHeartIcon} size={24} />

const ICONO_REGALO = <IconoVivo Icono={PartyPopperIcon} size={24} />

const ICONO_ENVIO = <IconoVivo Icono={TruckIcon} size={24} />

const ICONO_PAGO = <IconoVivo Icono={CreditCardIcon} size={24} />

export default function BenefitsSection() {
  return (
    <section aria-labelledby="beneficios-titulo" className="bg-sage px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <h2 id="beneficios-titulo" className="sr-only">
        Por qué elegirnos
      </h2>
      <ul className="mx-auto w-full max-w-[90rem] grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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
    </section>
  )
}
