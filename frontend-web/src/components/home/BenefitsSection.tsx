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
    <article className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70 text-brown"
      >
        {icono}
      </span>
      <div>
        <h2 className="text-sm font-semibold text-brown">{titulo}</h2>
        <p className="mt-1 text-xs leading-5 text-brown-soft">{descripcion}</p>
      </div>
    </article>
  )
}

const ICONO_HECHO_MANO = <IconoVivo Icono={HandHeartIcon} size={20} />

const ICONO_REGALO = <IconoVivo Icono={PartyPopperIcon} size={20} />

const ICONO_ENVIO = <IconoVivo Icono={TruckIcon} size={20} />

const ICONO_PAGO = <IconoVivo Icono={CreditCardIcon} size={20} />

export default function BenefitsSection() {
  return (
    <section className="bg-sage px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
      </div>
    </section>
  )
}
