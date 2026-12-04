import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form'
import { ApiError } from '../types/api'

export function aplicarErroresDeCampos<T extends FieldValues>(
  error: unknown,
  campos: ReadonlyArray<readonly [string, FieldPath<T>]>,
  setError: UseFormSetError<T>,
): boolean {
  if (!(error instanceof ApiError) || error.status !== 422 || !error.errors) return false

  const asignados = new Set<FieldPath<T>>()
  for (const [clave, campo] of campos) {
    const mensaje = error.errors[clave]?.[0]
    if (mensaje && !asignados.has(campo)) {
      setError(campo, { type: 'server', message: mensaje }, { shouldFocus: asignados.size === 0 })
      asignados.add(campo)
    }
  }
  return asignados.size > 0
}
