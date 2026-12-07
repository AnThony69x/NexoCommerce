/** Bloque de carga: mantiene el espacio del contenido para que la página no salte. Decorativo (no lo lee un lector de pantalla). */
export default function Esqueleto({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`motion-safe:animate-pulse rounded-xl bg-stone-200/80 ${className}`.trim()} />
}
