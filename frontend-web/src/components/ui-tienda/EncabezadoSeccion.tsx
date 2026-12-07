import type { ReactNode } from 'react'
import Insignia from './Insignia'

type Props = {
  etiqueta?: string
  titulo: string
  /** Enlace o botón a la derecha ("Ver todos"). */
  accion?: ReactNode
  /** Título más pequeño para secciones internas. */
  className?: string
}

/** Encabezado de una sección del Inicio: etiqueta pequeña, título serif y una acción opcional. */
export default function EncabezadoSeccion({ etiqueta, titulo, accion, className = '' }: Props) {
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div>
        {etiqueta && (
          <Insignia tamano="etiqueta" className="mb-3">
            {etiqueta}
          </Insignia>
        )}
        <h2 className="font-display text-3xl font-semibold tracking-tight text-brown sm:text-4xl">{titulo}</h2>
      </div>
      {accion}
    </div>
  )
}
