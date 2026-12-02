import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ShoppingBag } from 'lucide-react'

const { schemaMock } = vi.hoisted(() => ({
  schemaMock: vi.fn(),
}))

vi.mock('../config/supabase', () => ({
  DB_SCHEMA: 'map_selector',
  supabase: {
    schema: schemaMock,
  },
}))

import { crearPunto, eliminarPunto, obtenerPuntos } from './puntosService'

describe('services/puntosService', () => {
  beforeEach(() => {
    schemaMock.mockReset()
  })

  it('normaliza arreglos de categoría y disponibilidades al obtener puntos', async () => {
    const filasCrudas = [
      {
        id: 'p-1',
        titulo: 'Parque Central',
        latitud: 10.92,
        longitud: -74.76,
        categoria_id: 2,
        creado_en: '2026-01-01T00:00:00Z',
        categoria: [
          { id: 2, nombre: 'Parque', icono_nombre: 'Trees', color_hex: '#2F8F6B' },
        ],
        disponibilidades: [
          {
            disponibilidad: [
              { id: 1, nombre: 'Parqueadero', icono_nombre: 'CircleParking' },
            ],
          },
          { disponibilidad: null },
        ],
      },
    ]

    const order = vi.fn().mockResolvedValue({ data: filasCrudas, error: null })
    const select = vi.fn(() => ({ order }))
    const from = vi.fn(() => ({ select }))
    schemaMock.mockReturnValue({ from })

    const puntos = await obtenerPuntos()
    expect(puntos).toHaveLength(1)
    expect(puntos[0].categoria).toEqual({
      id: 2,
      nombre: 'Parque',
      icono_nombre: 'Trees',
      color_hex: '#2F8F6B',
    })
    expect(puntos[0].disponibilidades).toEqual([
      { id: 1, nombre: 'Parqueadero', icono_nombre: 'CircleParking' },
    ])
  })

  it('revierte la creación del punto si falla la sincronización de disponibilidades', async () => {
    const categoriaSelectEq = vi.fn(() => ({
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: 10 }, error: null }),
    }))

    const puntoInsertSingle = vi.fn().mockResolvedValue({
      data: { id: 'punto-nuevo' },
      error: null,
    })

    const rollbackEq = vi.fn().mockResolvedValue({ error: null })
    const rollbackDelete = vi.fn(() => ({ eq: rollbackEq }))

    const dispLimpiezaEq = vi.fn().mockResolvedValue({
      error: { message: 'Fallo RLS en pivote' },
    })

    const from = vi.fn((tabla: string) => {
      if (tabla === 'categorias') {
        return { select: vi.fn(() => ({ eq: categoriaSelectEq })) }
      }
      if (tabla === 'puntos_interes') {
        return {
          insert: vi.fn(() => ({
            select: vi.fn(() => ({ single: puntoInsertSingle })),
          })),
          delete: rollbackDelete,
        }
      }
      if (tabla === 'puntos_interes_disponibilidad') {
        return {
          delete: vi.fn(() => ({ eq: dispLimpiezaEq })),
        }
      }
      throw new Error(`Tabla inesperada: ${tabla}`)
    })
    schemaMock.mockReturnValue({ from })

    await expect(
      crearPunto({
        titulo: 'Tienda Norte',
        latitud: 10.95,
        longitud: -74.78,
        categoria: {
          nombre: 'Tienda',
          icono: 'ShoppingBag',
          color: '#3F6FB5',
          Icono: ShoppingBag,
        },
        disponibilidades: [],
      }),
    ).rejects.toThrow('No se pudo actualizar la disponibilidad: Fallo RLS en pivote')

    expect(rollbackEq).toHaveBeenCalledWith('id', 'punto-nuevo')
  })

  it('crea el punto sin enviar usuario_id: la base asigna auth.uid()', async () => {
    const categoriaSelectEq = vi.fn(() => ({
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: 10 }, error: null }),
    }))

    const puntoInsert = vi.fn((_fila: Record<string, unknown>) => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({
          data: { id: 'punto-1' },
          error: null,
        }),
      })),
    }))

    const puntoSelectEq = vi.fn(() => ({
      single: vi.fn().mockResolvedValue({
        data: {
          id: 'punto-1',
          titulo: 'Tienda Norte',
          latitud: 10.95,
          longitud: -74.78,
          categoria_id: 10,
          creado_en: '2026-01-03T00:00:00Z',
          categoria: {
            id: 10,
            nombre: 'Tienda',
            icono_nombre: 'ShoppingBag',
            color_hex: '#3F6FB5',
          },
          disponibilidades: [],
        },
        error: null,
      }),
    }))

    const disponibilidadSelectEq = vi.fn(() => ({
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    }))

    const disponibilidadInsert = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: { id: 2 }, error: null }),
      })),
    }))

    const pivotDeleteEq = vi.fn().mockResolvedValue({ error: null })
    const pivotInsert = vi.fn().mockResolvedValue({ error: null })

    const from = vi.fn((tabla: string) => {
      if (tabla === 'categorias') {
        return { select: vi.fn(() => ({ eq: categoriaSelectEq })) }
      }
      if (tabla === 'puntos_interes') {
        return {
          insert: puntoInsert,
          select: vi.fn(() => ({ eq: puntoSelectEq })),
        }
      }
      if (tabla === 'disponibilidad') {
        return {
          select: vi.fn(() => ({ eq: disponibilidadSelectEq })),
          insert: disponibilidadInsert,
        }
      }
      if (tabla === 'puntos_interes_disponibilidad') {
        return {
          delete: vi.fn(() => ({ eq: pivotDeleteEq })),
          insert: pivotInsert,
        }
      }
      throw new Error(`Tabla inesperada: ${tabla}`)
    })
    schemaMock.mockReturnValue({ from })

    const punto = await crearPunto({
      titulo: 'Tienda Norte',
      latitud: 10.95,
      longitud: -74.78,
      categoria: {
        nombre: 'Tienda',
        icono: 'ShoppingBag',
        color: '#3F6FB5',
        Icono: ShoppingBag,
      },
      disponibilidades: ['Baño'],
    })

    expect(punto.id).toBe('punto-1')
    expect(puntoInsert).toHaveBeenCalledWith({
      titulo: 'Tienda Norte',
      latitud: 10.95,
      longitud: -74.78,
      categoria_id: 10,
    })
    expect(puntoInsert.mock.calls[0][0]).not.toHaveProperty('usuario_id')
    expect(disponibilidadInsert).toHaveBeenCalledWith({
      nombre: 'Baño',
      icono_nombre: 'Bath',
    })
    expect(pivotInsert).toHaveBeenCalledWith([
      { punto_id: 'punto-1', disponibilidad_id: 2 },
    ])
  })

  it('lanza error descriptivo si eliminarPunto falla', async () => {
    const eq = vi.fn().mockResolvedValue({ error: { message: 'Permiso denegado' } })
    const del = vi.fn(() => ({ eq }))
    const from = vi.fn(() => ({ delete: del }))
    schemaMock.mockReturnValue({ from })

    await expect(eliminarPunto('p-99')).rejects.toThrow(
      'No se pudo eliminar el punto: Permiso denegado',
    )
  })
})
