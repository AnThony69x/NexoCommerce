import { Link } from 'react-router-dom'
import { ArrowRightIcon } from '../icons/arrow-right'
import { PartyPopperIcon } from '../icons/party-popper'
import IconoVivo from '../ui-tienda/IconoAnimado'
import ImagenSuave from '../ui-tienda/ImagenSuave'

type CategoryCardProps = {
  title: string
  description: string
  /** Sin imagen se muestra un fondo de marca con un icono (nunca un texto de relleno). */
  image?: string
  href: string
  /** Proporción alta en pantallas grandes: se usa cuando hay 4 tarjetas en una fila. */
  vertical?: boolean
}

export default function CategoryCard({
  title,
  description,
  image,
  href,
  vertical = false,
}: CategoryCardProps) {
  const proporcion = vertical ? 'aspect-[4/3] lg:aspect-[3/4]' : 'aspect-[4/3]'

  return (
    <Link
      to={href}
      className="group relative block overflow-hidden rounded-3xl bg-rose-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2"
    >
      {image ? (
        <ImagenSuave
          loading="lazy"
          decoding="async"
          src={image}
          alt=""
          width={800}
          height={600}
          className={`${proporcion} w-full object-cover transition-transform duration-500 group-hover:scale-105`}
        />
      ) : (
        <div className={`${proporcion} flex w-full items-start justify-center bg-gradient-to-br from-rose-soft via-cream-rose to-sage pt-[18%] text-rose-brand-dark`}>
          <IconoVivo Icono={PartyPopperIcon} size={72} />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brown/90 via-brown/55 to-transparent px-5 pb-5 pt-20 text-white">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold">{title}</h3>
            {description && (
              <p className="mt-1 line-clamp-2 text-sm leading-5 text-white/90">
                {description}
              </p>
            )}
          </div>
          <IconoVivo Icono={ArrowRightIcon} size={20} className="mb-1 shrink-0" />
        </div>
      </div>
    </Link>
  )
}
