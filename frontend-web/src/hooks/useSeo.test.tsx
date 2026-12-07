import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSeo } from './useSeo'

function Pagina({ seo }: { seo: Parameters<typeof useSeo>[0] }) {
  useSeo(seo)
  return null
}

describe('useSeo', () => {
  it('fija título, descripción y datos estructurados, y los quita al salir', () => {
    document.head.innerHTML = ''
    const { unmount } = render(<Pagina seo={{ titulo: 'Torta', descripcion: 'Una torta', jsonLd: { '@type': 'Product', name: 'Torta' } }} />)
    expect(document.title).toBe('Torta · Dulces Aesca')
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Una torta')
    expect(JSON.parse(document.head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}').name).toBe('Torta')
    unmount()
    expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull()
  })

  it('no hace nada mientras los datos cargan (null)', () => {
    document.head.innerHTML = ''
    document.title = 'Antes'
    render(<Pagina seo={null} />)
    expect(document.title).toBe('Antes')
    expect(document.head.querySelector('script')).toBeNull()
  })
})
