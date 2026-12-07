import type { Resultado } from './texto'

/**
 * Días mínimos de anticipación para la fecha de entrega.
 * Es una regla SOLO del frontend: el backend hoy acepta cualquier fecha desde hoy (ver `ACUERDO-VALIDACIONES.md`).
 */
export const DIAS_ANTICIPACION_ENTREGA = 3

export const MENSAJE_FECHA_ANTICIPACION = `Los pedidos deben realizarse con mínimo ${DIAS_ANTICIPACION_ENTREGA} días de anticipación.`

/** Convierte "yyyy-mm-dd" en una fecha local; null si no es una fecha real (por ejemplo 2026-02-31). */
function aFechaLocal(valor: string): Date | null {
  const partes = valor.split('-')
  if (partes.length !== 3) return null
  const [anio, mes, dia] = partes.map(Number)
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return null
  const fecha = new Date(anio, mes - 1, dia)
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null
  return fecha
}

function aISOFechaLocal(fecha: Date): string {
  const mes = `${fecha.getMonth() + 1}`.padStart(2, '0')
  const dia = `${fecha.getDate()}`.padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

/** Fecha mínima de entrega (yyyy-mm-dd), calculada con la hora local: hoy más los días de anticipación. */
export function fechaMinimaEntrega(desde: Date = new Date()): string {
  return aISOFechaLocal(new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + DIAS_ANTICIPACION_ENTREGA))
}

/** Fecha de entrega: obligatoria, real y con la anticipación mínima. Se usa como `validate` de React Hook Form. */
export function validarFechaEntrega(valor: string): Resultado {
  if (!valor) return 'La fecha de entrega es obligatoria.'
  const fecha = aFechaLocal(valor)
  if (!fecha) return 'Ingresa una fecha válida.'
  return aISOFechaLocal(fecha) >= fechaMinimaEntrega() ? true : MENSAJE_FECHA_ANTICIPACION
}
