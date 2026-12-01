import { describe, expect, it } from 'vitest'
import { crearIconoPin } from './iconosLeaflet'

describe('utils/iconosLeaflet', () => {
  it('genera un divIcon con color válido, clase base y SVG renderizado', () => {
    const icono = crearIconoPin('#3F6FB5', 'ShoppingBag')
    const html = String(icono.options.html)

    expect(icono.options.className).toBe('pin-contenedor')
    expect(icono.options.iconSize).toEqual([38, 46])
    expect(html).toContain('class="pin"')
    expect(html).not.toContain('pin-temporal')
    expect(html).toContain('background:#3F6FB5')
    expect(html).toContain('<svg')
  })

  it('aplica clase temporal, color seguro y MapPin de respaldo si el icono no existe', () => {
    const icono = crearIconoPin('color-invalido', 'IconoInexistente', true)
    const html = String(icono.options.html)

    expect(html).toContain('pin pin-temporal')
    expect(html).toContain('background:#0E7C86')
    expect(html).toContain('<svg')
  })
})
