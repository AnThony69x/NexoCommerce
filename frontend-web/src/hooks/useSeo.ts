import { useEffect } from 'react'

type Seo = {
  titulo: string
  descripcion?: string
  /** Datos estructurados (JSON-LD) para buscadores, por ejemplo un `Product`. */
  jsonLd?: Record<string, unknown>
}

function fijarMeta(nombre: string, contenido: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[name="${nombre}"]`)
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = nombre
    document.head.appendChild(meta)
  }
  meta.content = contenido
}

/** Título, descripción y datos estructurados de una página. Pasa `null` mientras los datos cargan. */
export function useSeo(seo: Seo | null) {
  const clave = seo ? JSON.stringify(seo) : ''
  useEffect(() => {
    if (!clave) return
    const { titulo, descripcion, jsonLd } = JSON.parse(clave) as Seo
    document.title = `${titulo} · Dulces Aesca`
    if (descripcion) fijarMeta('description', descripcion)
    let script: HTMLScriptElement | undefined
    if (jsonLd) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
    return () => script?.remove()
  }, [clave])
}
