import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { deliveryFormDefaultValues, type DeliveryFormData } from '../../types/checkout'
import DeliveryForm from './DeliveryForm'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { nombre_completo: 'Ana Pérez' } }) }))

function Formulario({ alEnviar }: { alEnviar: (datos: DeliveryFormData) => void }) {
  const methods = useForm<DeliveryFormData>({ defaultValues: deliveryFormDefaultValues })
  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit(alEnviar)}>
        <DeliveryForm />
        <button type="submit">Enviar</button>
      </form>
    </FormProvider>
  )
}

describe('DeliveryForm: validaciones', () => {
  it('muestra el error del teléfono junto al campo y lo enlaza con aria-describedby', async () => {
    const alEnviar = vi.fn()
    render(<Formulario alEnviar={alEnviar} />)
    fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: '12ab' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    const alerta = (await screen.findByText(/solo puede tener números/)).closest('[role="alert"]') as HTMLElement
    expect(alerta).not.toBeNull()
    const campo = screen.getByLabelText(/Teléfono/)
    expect(campo.getAttribute('aria-invalid')).toBe('true')
    expect(campo.getAttribute('aria-describedby')).toContain(alerta.id)
    expect(alEnviar).not.toHaveBeenCalled()
  })

  it('pide dirección solo si la entrega es a domicilio', async () => {
    render(<Formulario alEnviar={vi.fn()} />)
    expect(screen.queryByLabelText(/Dirección/)).toBeNull()
    fireEvent.change(screen.getByLabelText('Tipo de entrega'), { target: { value: 'DOMICILIO' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0))
    expect(screen.getByLabelText(/Dirección/).getAttribute('aria-invalid')).toBe('true')
  })
})
