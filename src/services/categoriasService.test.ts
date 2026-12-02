import { beforeEach, describe, expect, it, vi } from 'vitest'

const { schemaMock } = vi.hoisted(() => ({
  schemaMock: vi.fn(),
}))

vi.mock('../config/supabase', () => ({
  DB_SCHEMA: 'map_selector',
  supabase: {
    schema: schemaMock,
  },
}))

import {
  crearCategoriaPersonalizada,
  eliminarCategoriaConPuntos,
  obtenerCategorias,
} from './categoriasService'

describe('services/categoriasService', () => {
  beforeEach(() => {
    schemaMock.mockReset()
  })

  it('obtiene las categorías ordenadas', async () => {
    const filas = [
      { id: 1, nombre: 'Alerta', icono_nombre: 'TriangleAlert', color_hex: '#D99A2B' },
    ]
    const order = vi.fn().mockResolvedValue({ data: filas, error: null })
    const select = vi.fn(() => ({ order }))
    const from = vi.fn(() => ({ select }))
    schemaMock.mockReturnValue({ from })

    const resultado = await obtenerCategorias()
    expect(schemaMock).toHaveBeenCalledWith('map_selector')
    expect(from).toHaveBeenCalledWith('categorias')
    expect(resultado).toEqual(filas)
  })

  it('crea la categoría sin enviar usuario_id: la base asigna auth.uid()', async () => {
    const fila = {
      id: 3,
      nombre: 'Tienda',
      icono_nombre: 'ShoppingBag',
      color_hex: '#3F6FB5',
    }
    const single = vi.fn().mockResolvedValue({ data: fila, error: null })
    const select = vi.fn(() => ({ single }))
    const insert = vi.fn((_fila: Record<string, unknown>) => ({ select }))
    const from = vi.fn(() => ({ insert }))
    schemaMock.mockReturnValue({ from })

    await expect(
      crearCategoriaPersonalizada({
        nombre: '  Tienda  ',
        icono: 'ShoppingBag',
        color: '#3F6FB5',
      }),
    ).resolves.toEqual(fila)

    expect(insert).toHaveBeenCalledWith({
      nombre: 'Tienda',
      icono_nombre: 'ShoppingBag',
      color_hex: '#3F6FB5',
    })
    expect(insert.mock.calls[0][0]).not.toHaveProperty('usuario_id')
  })

  it('traduce error 23505 a mensaje legible al crear categoría duplicada', async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '23505', message: 'duplicate key value' },
    })
    const select = vi.fn(() => ({ single }))
    const insert = vi.fn(() => ({ select }))
    const from = vi.fn(() => ({ insert }))
    schemaMock.mockReturnValue({ from })

    await expect(
      crearCategoriaPersonalizada({
        nombre: 'Tienda',
        icono: 'ShoppingBag',
        color: '#3F6FB5',
      }),
    ).rejects.toThrow('Ya existe un POI personalizado con ese nombre.')
  })

  it('elimina primero los puntos asociados y luego la categoría', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { id: 7 }, error: null })
    const eqSelect = vi.fn(() => ({ maybeSingle }))
    const select = vi.fn(() => ({ eq: eqSelect }))

    const eqDeleteCat = vi.fn().mockResolvedValue({ error: null })
    const deleteCat = vi.fn(() => ({ eq: eqDeleteCat }))

    const eqDeletePuntos = vi.fn().mockResolvedValue({ error: null })
    const deletePuntos = vi.fn(() => ({ eq: eqDeletePuntos }))

    const from = vi.fn((tabla: string) => {
      if (tabla === 'categorias') {
        return { select, delete: deleteCat }
      }
      if (tabla === 'puntos_interes') {
        return { delete: deletePuntos }
      }
      throw new Error(`Tabla inesperada: ${tabla}`)
    })
    schemaMock.mockReturnValue({ from })

    await eliminarCategoriaConPuntos('Parque')

    expect(eqDeletePuntos).toHaveBeenCalledWith('categoria_id', 7)
    expect(eqDeleteCat).toHaveBeenCalledWith('id', 7)
  })

  it('falla si la categoría a eliminar no existe', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null })
    const eq = vi.fn(() => ({ maybeSingle }))
    const select = vi.fn(() => ({ eq }))
    const from = vi.fn(() => ({ select }))
    schemaMock.mockReturnValue({ from })

    await expect(eliminarCategoriaConPuntos('Fantasma')).rejects.toThrow(
      'Ese POI ya no existe.',
    )
  })
})
