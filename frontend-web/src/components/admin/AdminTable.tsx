import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSeccionAdmin } from '../../hooks/useSeccionAdmin'

type AdminTableProps = {
  encabezados: string[]
  children: ReactNode
}

export default function AdminTable({ encabezados, children }: AdminTableProps) {
  const seccion = useSeccionAdmin()
  const contenedor = useRef<HTMLDivElement>(null)
  // Hay más columnas a la derecha: se avisa con un degradado, sobre todo útil en el celular.
  const [masADerecha, setMasADerecha] = useState(false)

  useEffect(() => {
    const el = contenedor.current
    if (!el) return
    const medir = () => setMasADerecha(el.scrollWidth - el.clientWidth - el.scrollLeft > 4)
    medir()
    el.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    return () => {
      el.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
    }
  }, [children])

  return (
    <div className="relative rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div ref={contenedor} className="overflow-x-auto rounded-2xl">
        <table className="min-w-full text-left text-sm">
          <thead>
            <tr className={`border-b border-stone-200 ${seccion?.tono.encabezado ?? 'bg-stone-100/70'}`}>
              {encabezados.map((encabezado) => (
                <th
                  key={encabezado}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-stone-700"
                >
                  {encabezado}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_tr]:transition-colors [&_tr:hover]:bg-stone-50">
            {children}
          </tbody>
        </table>
      </div>
      {masADerecha && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-2xl bg-gradient-to-l from-stone-300/70 to-transparent"
        />
      )}
    </div>
  )
}
