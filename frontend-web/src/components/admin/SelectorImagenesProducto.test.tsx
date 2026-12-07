import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import SelectorImagenesProducto from './SelectorImagenesProducto'

const { subir } = vi.hoisted(() => ({ subir: vi.fn() }))
vi.mock('../../contexts/AdminContext', () => ({
  useAdmin: () => ({ subirMultimedia: subir }),
  useAdminResource: () => ({ data: [], estado: 'exito' }),
}))

it('identifica el campo de producto al rechazar un archivo y permite una imagen válida', async () => {
  subir.mockResolvedValue({ url: '/demo.png' })
  const cambiar = vi.fn()
  render(<SelectorImagenesProducto seleccionadas={[]} onCambiar={cambiar} />)
  const campo = screen.getByLabelText('Subir imagen desde el equipo')
  fireEvent.change(campo, { target: { files: [new File(['demo'], 'demo.pdf', { type: 'application/pdf' })] } })
  expect(await screen.findByText('La imagen del producto debe ser una imagen JPG, PNG o WebP.')).toBeTruthy()
  expect(subir).not.toHaveBeenCalled()
  const imagen = new File(['demo'], 'demo.png', { type: 'image/png' })
  fireEvent.change(campo, { target: { files: [imagen] } })
  await waitFor(() => expect(cambiar).toHaveBeenCalledWith(['/demo.png']))
  expect(subir).toHaveBeenCalledExactlyOnceWith(imagen, 'productos')
})
