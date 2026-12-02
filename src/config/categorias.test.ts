import { describe, expect, it } from 'vitest'
import { MapPin } from 'lucide-react'
import {
  buscarCategoria,
  CATEGORIAS,
  colorParaNombre,
  colorSeguro,
  PALETA_CATEGORIAS,
  registrarCategorias,
  reiniciarCategorias,
  todasLasCategorias,
} from './categorias'

describe('config/categorias', () => {
  it('valida colores hexadecimales y usa respaldo seguro cuando son inválidos', () => {
    expect(colorSeguro('#3F6FB5')).toBe('#3F6FB5')
    expect(colorSeguro('#abcdef')).toBe('#abcdef')
    expect(colorSeguro('#123')).toBe('#0E7C86')
    expect(colorSeguro('rojo')).toBe('#0E7C86')
    expect(colorSeguro(null)).toBe('#0E7C86')
    expect(colorSeguro(undefined)).toBe('#0E7C86')
  })

  it('asigna un color determinista dentro de la paleta', () => {
    const color1 = colorParaNombre('Hospital')
    const color2 = colorParaNombre('Hospital')
    expect(color1).toBe(color2)
    expect(PALETA_CATEGORIAS).toContain(color1)
  })

  it('usa el catálogo base antes de registrar filas y lo actualiza al registrar', () => {
    expect(todasLasCategorias()).toEqual(CATEGORIAS)

    registrarCategorias([
      { nombre: '  Farmacia  ', icono_nombre: 'ShoppingBag', color_hex: '#2F8F6B' },
      { nombre: '   ', icono_nombre: 'Trees', color_hex: '#000000' },
      { nombre: 'Custom', icono_nombre: 'IconoDesconocido', color_hex: 'invalido' },
    ])

    const activas = todasLasCategorias()
    expect(activas).toHaveLength(2)
    expect(activas[0].nombre).toBe('Farmacia')
    expect(activas[1].color).toBe('#0E7C86')
    expect(activas[1].Icono).toBe(MapPin)

    expect(buscarCategoria('Farmacia')?.color).toBe('#2F8F6B')
    expect(buscarCategoria('Inexistente')).toBeNull()
    expect(buscarCategoria(null)).toBeNull()
  })

  it('vuelve al catálogo de respaldo al reiniciar la sesión', () => {
    registrarCategorias([
      { nombre: 'Farmacia', icono_nombre: 'ShoppingBag', color_hex: '#2F8F6B' },
    ])
    expect(todasLasCategorias()).not.toEqual(CATEGORIAS)

    reiniciarCategorias()

    expect(todasLasCategorias()).toEqual(CATEGORIAS)
  })
})
