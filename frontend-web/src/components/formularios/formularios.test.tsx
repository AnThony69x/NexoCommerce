import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AlertaError from './AlertaError'
import CampoFormulario, { CLASE_CONTROL } from './CampoFormulario'

afterEach(cleanup)

describe('CampoFormulario', () => {
  it('asocia etiqueta, control, ayuda y error con los atributos de accesibilidad', () => {
    render(
      <CampoFormulario id="tel" etiqueta="Teléfono" ayuda="Ej. 0991234567" error="El teléfono es obligatorio." obligatorio>
        {(p) => <input {...p} className={CLASE_CONTROL} />}
      </CampoFormulario>,
    )
    const campo = screen.getByLabelText(/Teléfono/)
    expect(campo.getAttribute('aria-invalid')).toBe('true')
    expect(campo.getAttribute('aria-required')).toBe('true')
    expect(campo.getAttribute('aria-describedby')).toBe('tel-error tel-ayuda')

    const error = screen.getByRole('alert')
    expect(error.textContent).toContain('El teléfono es obligatorio.')
    expect(error.id).toBe('tel-error')
    expect(screen.getByText('Ej. 0991234567').id).toBe('tel-ayuda')
    expect(screen.getByText('(obligatorio)')).toBeTruthy()
  })

  it('sin error no marca el campo como inválido ni muestra alerta', () => {
    render(
      <CampoFormulario id="nombre" etiqueta="Nombre">
        {(p) => <input {...p} />}
      </CampoFormulario>,
    )
    const campo = screen.getByLabelText('Nombre')
    expect(campo.getAttribute('aria-invalid')).toBe('false')
    expect(campo.getAttribute('aria-describedby')).toBeNull()
    expect(campo.getAttribute('aria-required')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('sirve para textarea y select', () => {
    render(
      <>
        <CampoFormulario id="nota" etiqueta="Nota" error="Muy larga">
          {(p) => <textarea {...p} />}
        </CampoFormulario>
        <CampoFormulario id="tipo" etiqueta="Tipo">
          {(p) => (
            <select {...p}>
              <option>Retiro</option>
            </select>
          )}
        </CampoFormulario>
      </>,
    )
    expect(screen.getByLabelText('Nota').tagName).toBe('TEXTAREA')
    expect(screen.getByLabelText('Tipo').tagName).toBe('SELECT')
  })
})

describe('AlertaError', () => {
  it('muestra título, mensaje y lista de errores', () => {
    render(<AlertaError mensaje="Revisa los datos." errores={['Teléfono inválido', 'Fecha inválida']} />)
    const alerta = screen.getByRole('alert')
    expect(alerta.textContent).toContain('No pudimos completar la acción')
    expect(alerta.textContent).toContain('Revisa los datos.')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('ofrece reintentar solo si se le da la función', () => {
    const reintentar = vi.fn()
    const { rerender } = render(<AlertaError mensaje="Falló" />)
    expect(screen.queryByRole('button')).toBeNull()

    rerender(<AlertaError mensaje="Falló" onReintentar={reintentar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))
    expect(reintentar).toHaveBeenCalledTimes(1)
  })

  it('lleva el foco al aviso cuando se le pide', () => {
    render(<AlertaError mensaje="Falló" enfocar />)
    expect(document.activeElement).toBe(screen.getByRole('alert'))
  })
})
