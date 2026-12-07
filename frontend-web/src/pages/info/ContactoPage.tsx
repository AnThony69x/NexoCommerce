import { useEffect, useState } from 'react'
import BackButton from '../../components/common/BackButton'
import { apiClient } from '../../services/api'
import type { ApiEnvelope } from '../../types/api'

interface DatosTienda {
  telefono: string | null
  correo: string | null
  direccion: string | null
}

export default function ContactoPage() {
  const [tienda, setTienda] = useState<DatosTienda | null>(null)

  useEffect(() => {
    apiClient
      .get<ApiEnvelope<DatosTienda>>('/tienda/configuracion')
      .then(({ data }) => setTienda(data.data))
      .catch(() => setTienda(null))
  }, [])

  // Solo se muestran los datos que la tienda configuro en el panel admin.
  const filas = [
    ['Teléfono', tienda?.telefono],
    ['Correo', tienda?.correo],
    ['Dirección', tienda?.direccion],
  ].filter((f): f is [string, string] => Boolean(f[1]))

  return (
    <main className="min-h-[calc(100vh-17rem)] bg-stone-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <BackButton fallback="/" />
        <article className="rounded-xl border border-stone-200 bg-white p-6 sm:p-10">
          <h1 className="text-3xl font-semibold text-stone-800">Contacto</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Estamos para ayudarte con tus pedidos y diseños personalizados.
          </p>

          <section className="mt-8">
            <h2 className="text-base font-semibold text-stone-800">Datos de la tienda</h2>
            {filas.length > 0 ? (
              <dl className="mt-2 space-y-2 text-sm text-stone-600">
                {filas.map(([k, v]) => (
                  <div key={k}>
                    <dt className="inline font-medium text-stone-800">{k}: </dt>
                    <dd className="inline">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-sm leading-6 text-stone-600">
                Muy pronto publicaremos aquí nuestros datos de contacto.
              </p>
            )}
          </section>

          <section className="mt-6">
            <h2 className="text-base font-semibold text-stone-800">Horarios</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Lunes a viernes: 9:00 – 18:00. Sábados: 10:00 – 14:00.
            </p>
          </section>

          <section className="mt-6">
            <h2 className="text-base font-semibold text-stone-800">Sobre un pedido</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Revisa el estado en "Mis pedidos" antes de escribirnos; ahí ves el pago y el historial.
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
