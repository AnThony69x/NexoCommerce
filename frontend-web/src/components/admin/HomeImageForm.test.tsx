import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { subirImagenInicio } from '../../services/homeImagesService'
import HomeImageForm from './HomeImageForm'

vi.mock('../../services/homeImagesService', () => ({
  subirImagenInicio: vi.fn(),
}))

it('reintenta guardar la referencia sin volver a subir la misma foto', async () => {
  const imagen = { id: 42, ruta_archivo: 'categorias/reposteria.png', url: '/fotos/reposteria.png' }
  const guardar = vi.fn()
    .mockRejectedValueOnce(new Error('No se pudo guardar la categoría.'))
    .mockResolvedValueOnce(imagen.url)
  vi.mocked(subirImagenInicio).mockResolvedValue(imagen)

  render(<HomeImageForm titulo="Repostería" imagenActual="/fotos/anterior.png" destino="categorias" onGuardar={guardar} />)
  const archivo = new File(['foto'], 'reposteria.png', { type: 'image/png' })
  fireEvent.change(screen.getByLabelText('Nueva foto'), { target: { files: [archivo] } })
  const formulario = screen.getByRole('form', { name: 'Repostería' })
  fireEvent.submit(formulario)

  await screen.findByText('No se pudo guardar la categoría.')
  expect(screen.getByRole('img').getAttribute('src')).toBe('/fotos/anterior.png')

  fireEvent.submit(formulario)

  await screen.findByText('Foto guardada en el inicio de la tienda.')
  expect(screen.getByRole('img').getAttribute('src')).toBe(imagen.url)
  expect(subirImagenInicio).toHaveBeenCalledExactlyOnceWith(archivo, 'categorias')
  expect(guardar).toHaveBeenLastCalledWith(imagen)
})

it('muestra la portada al terminar la subida sin guardar una referencia aparte', async () => {
  const imagen = { id: 43, ruta_archivo: 'tienda/portada-nueva.png', url: '/fotos/portada.png' }
  vi.mocked(subirImagenInicio).mockResolvedValue(imagen)
  render(<HomeImageForm titulo="Portada" imagenActual={null} destino="portada" />)
  const archivo = new File(['foto'], 'portada.png', { type: 'image/png' })
  fireEvent.change(screen.getByLabelText('Nueva foto'), { target: { files: [archivo] } })
  fireEvent.submit(screen.getByRole('form', { name: 'Portada' }))

  await screen.findByText('Foto guardada en el inicio de la tienda.')
  expect(screen.getByRole('img').getAttribute('src')).toBe(imagen.url)
  expect(subirImagenInicio).toHaveBeenLastCalledWith(archivo, 'portada')
})
