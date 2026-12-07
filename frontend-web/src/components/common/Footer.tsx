import { Link } from 'react-router-dom'
import IconoVivo from '../ui-tienda/IconoAnimado'
import { GithubIcon } from '../icons/github'
import logo from '../../assets/logo.png'


export default function Footer() {
  return (
    <footer className="bg-brown px-4 py-14 text-stone-300 xl:py-16 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[90rem] grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-5 lg:gap-10">
        {/* Marca */}
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold text-white">
            <img src={logo} alt="" aria-hidden="true" width={256} height={256} className="h-11 w-11" />
            Dulces Aesca
          </Link>
          <p className="mt-4 max-w-xs text-base leading-7 text-stone-400">
            Repostería artesanal, regalos personalizados y detalles hechos para
            celebrar lo que importa.
          </p>
        </div>

        {/* Comprar */}
        <div>
          <h2 className="text-lg font-semibold text-white">Comprar</h2>
          <ul className="mt-4 space-y-2.5 text-base text-stone-400">
            <li>
              <Link to="/catalogo" className="transition-colors hover:text-white">
                Tienda
              </Link>
            </li>
            <li>
              <Link
                to="/reposteria"
                className="transition-colors hover:text-white"
              >
                Repostería
              </Link>
            </li>
            <li>
              <Link to="/detalles" className="transition-colors hover:text-white">
                Detalles personalizados
              </Link>
            </li>
            <li>
              <Link
                to="/sublimacion"
                className="transition-colors hover:text-white"
              >
                Sublimación
              </Link>
            </li>
          </ul>
        </div>

        {/* Ayuda */}
        <div>
          <h2 className="text-lg font-semibold text-white">Ayuda</h2>
          <ul className="mt-4 space-y-2.5 text-base text-stone-400">
            <li>
              <Link to="/envios" className="transition-colors hover:text-white">
                Envíos y entregas
              </Link>
            </li>
            <li>
              <Link to="/preguntas-frecuentes" className="transition-colors hover:text-white">
                Preguntas frecuentes
              </Link>
            </li>
            <li>
              <Link to="/contacto" className="transition-colors hover:text-white">
                Contacto
              </Link>
            </li>
          </ul>
        </div>

        {/* Tiendas */}
        <div>
          <h2 className="text-lg font-semibold text-white">Tiendas</h2>
          <div className="mt-4 space-y-2.5 text-base leading-7 text-stone-400">
            <p>Lunes a viernes: 9:00 – 18:00</p>
            <p>Sábados: 10:00 – 14:00</p>
          </div>
        </div>

        {/* Colaboradores */}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="text-lg font-semibold text-white">Colaboradores</h2>
          <ul className="mt-4 space-y-2.5 text-base leading-7 text-stone-300">
            <li>
              <a
                href="https://github.com/EmilioSle"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Emilio Cardenas en GitHub"
              >
                Emilio Cardenas.
                <IconoVivo Icono={GithubIcon} size={18} className="text-stone-400 transition-colors group-hover:text-white" />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/NathaliaAngulo"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Nathalia Angulo en GitHub"
              >
                Nathalia Aracely.
                <IconoVivo Icono={GithubIcon} size={18} className="text-stone-400 transition-colors group-hover:text-white" />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/melanieperez26"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Melenie Pérez en GitHub"
              >
                Melenie Pérez.
                <IconoVivo Icono={GithubIcon} size={18} className="text-stone-400 transition-colors group-hover:text-white" />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/AnThony69x"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Anthony Mejia en GitHub"
              >
                Anthony Mejia.
                <IconoVivo Icono={GithubIcon} size={18} className="text-stone-400 transition-colors group-hover:text-white" />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/mintriago123"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Michael Intriago en GitHub"
              >
                Michael Intriago.
                <IconoVivo Icono={GithubIcon} size={18} className="text-stone-400 transition-colors group-hover:text-white" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Copyright */}
      <div className="mx-auto w-full max-w-[90rem] mt-12 border-t border-white/10 pt-6 text-[0.9375rem] text-stone-400">
        © 2026 Dulces Aesca. Todos los derechos reservados.{' '}
        <Link to="/privacidad" className="hover:text-white">
          Privacidad
        </Link>{' '}
        ·{' '}
        <Link to="/terminos" className="hover:text-white">
          Términos
        </Link>
      </div>
    </footer>
  )
}
