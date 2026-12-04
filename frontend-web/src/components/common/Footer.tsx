import { Link } from 'react-router-dom'

function GitHubIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0 text-stone-400 transition-colors group-hover:text-white"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="bg-brown px-4 py-12 text-stone-300 sm:px-6 lg:px-8">
      <div className="mx-auto grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
        {/* Marca */}
        <div>
          <Link to="/" className="font-display text-xl font-semibold text-white">
            Dulces Aesca
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-stone-400">
            Repostería artesanal, regalos personalizados y detalles hechos para
            celebrar lo que importa.
          </p>
        </div>

        {/* Comprar */}
        <div>
          <h2 className="text-sm font-semibold text-white">Comprar</h2>
          <ul className="mt-3 space-y-2 text-sm text-stone-400">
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
          <h2 className="text-sm font-semibold text-white">Ayuda</h2>
          <ul className="mt-3 space-y-2 text-sm text-stone-400">
            <li>Envíos y entregas</li>
            <li>Preguntas frecuentes</li>
            <li>
              <a
                href="mailto:contacto@dulcesaesca.com"
                className="transition-colors hover:text-white"
              >
                Contacto
              </a>
            </li>
          </ul>
        </div>

        {/* Tiendas */}
        <div>
          <h2 className="text-sm font-semibold text-white">Tiendas</h2>
          <div className="mt-3 space-y-2 text-sm leading-6 text-stone-400">
            <p>Lunes a viernes: 9:00 – 18:00</p>
            <p>Sábados: 10:00 – 14:00</p>
            <p>
              <a
                href="tel:+00000000000"
                className="transition-colors hover:text-white"
              >
                +00 000 000 000
              </a>
            </p>
            <p>
              <a
                href="mailto:contacto@dulcesaesca.com"
                className="transition-colors hover:text-white"
              >
                contacto@dulcesaesca.com
              </a>
            </p>
          </div>
        </div>

        {/* Colaboradores */}
        <div>
          <h2 className="text-sm font-semibold text-white">Colaboradores</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-stone-300">
            <li>
              <a
                href="https://github.com/EmilioSle"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Emilio Cardenas en GitHub"
              >
                Emilio Cardenas.
                <GitHubIcon />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/NathaliaAngulo"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Nathalia Angulo en GitHub"
              >
                Nathalia Aracely.
                <GitHubIcon />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/melanieperez26"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Melenie Pérez en GitHub"
              >
                Melenie Pérez.
                <GitHubIcon />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/AnThony69x"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Anthony Mejia en GitHub"
              >
                Anthony Mejia.
                <GitHubIcon />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/mintriago123"
                className="group inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-stone-300"
                aria-label="Michael Intriago en GitHub"
              >
                Michael Intriago.
                <GitHubIcon />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Copyright */}
      <div className="mx-auto mt-10 border-t border-white/10 pt-5 text-xs text-stone-500">
        © 2026 Dulces Aesca. Todos los derechos reservados. Privacidad ·
        Términos
      </div>
    </footer>
  )
}
