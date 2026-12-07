import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import Esqueleto from './Esqueleto'

/**
 * Imagen con esqueleto de carga: muestra un bloque pulsante hasta que la foto llega y
 * entonces la hace aparecer con un fundido. Si la imagen ya estaba en caché, aparece al instante.
 * Las clases de `className` van a la imagen, igual que en un `<img>`; `envoltura` da clases al contenedor (por ejemplo `h-full`).
 */
export default function ImagenSuave({
  className = '',
  envoltura = '',
  onLoad,
  onError,
  alt = '',
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { envoltura?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const [lista, setLista] = useState(false)

  useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth > 0) setLista(true)
  }, [props.src])

  return (
    <span className={`relative block ${envoltura}`.trim()}>
      {!lista && <Esqueleto className="absolute inset-0 rounded-none" />}
      {/* El fundido va en un contenedor para no pisar las transiciones propias de la imagen (zoom al pasar el mouse). */}
      <span className={`block transition-opacity duration-500 motion-reduce:transition-none ${lista ? 'opacity-100' : 'opacity-0'} ${envoltura}`.trim()}>
        <img
          ref={ref}
          alt={alt}
          loading="lazy"
          decoding="async"
          {...props}
          onLoad={(event) => {
            setLista(true)
            onLoad?.(event)
          }}
          onError={(event) => {
            setLista(true)
            onError?.(event)
          }}
          className={className}
        />
      </span>
    </span>
  )
}
