import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PuntoInteres } from '../types/mapa.types'

const {
  obtenerPuntosMock,
  crearPuntoMock,
  actualizarPuntoMock,
  eliminarPuntoMock,
} = vi.hoisted(() => ({
  obtenerPuntosMock: vi.fn(),
  crearPuntoMock: vi.fn(),
  actualizarPuntoMock: vi.fn(),
  eliminarPuntoMock: vi.fn(),
}))

vi.mock('../services/puntosService', () => ({
  obtenerPuntos: obtenerPuntosMock,
  crearPunto: crearPuntoMock,
  actualizarPunto: actualizarPuntoMock,
  eliminarPunto: eliminarPuntoMock,
}))

import { usePuntos } from './usePuntos'

const PUNTOS_BASE: PuntoInteres[] = [
  {
    id: '1',
    titulo: 'Gran Bazar',
    latitud: 10.92,
    longitud: -74.77,
    categoria_id: 1,
    creado_en: '2026-01-02T00:00:00Z',
    categoria: {
      id: 1,
      nombre: 'Tienda',
      icono_nombre: 'ShoppingBag',
      color_hex: '#3F6FB5',
    },
    disponibilidades: [
      { id: 1, nombre: 'Venta de Productos', icono_nombre: 'ShoppingBag' },
    ],
  },
  {
    id: '2',
    titulo: 'Parque Muvdi',
    latitud: 10.91,
    longitud: -74.76,
    categoria_id: 2,
    creado_en: '2026-01-01T00:00:00Z',
    categoria: {
      id: 2,
      nombre: 'Parque',
      icono_nombre: 'Trees',
      color_hex: '#2F8F6B',
    },
    disponibilidades: [{ id: 2, nombre: 'Baño', icono_nombre: 'Bath' }],
  },
]

describe('hooks/usePuntos', () => {
  beforeEach(() => {
    obtenerPuntosMock.mockResolvedValue(PUNTOS_BASE)
    crearPuntoMock.mockReset()
    actualizarPuntoMock.mockReset()
    eliminarPuntoMock.mockReset()
  })

  it('carga puntos y filtra por texto (título o disponibilidad) y categoría', async () => {
    const { result } = renderHook(() => usePuntos())

    await waitFor(() => expect(result.current.cargando).toBe(false))
    expect(result.current.puntosFiltrados).toHaveLength(2)

    act(() => {
      result.current.setTermino('baño')
    })
    expect(result.current.puntosFiltrados.map((p) => p.id)).toEqual(['2'])

    act(() => {
      result.current.limpiarFiltros()
      result.current.setCategoriaActiva('Tienda')
    })
    expect(result.current.puntosFiltrados.map((p) => p.id)).toEqual(['1'])
  })

  it('maneja errores al eliminar un punto sin perder la lista existente', async () => {
    eliminarPuntoMock.mockRejectedValueOnce(new Error('Sin conexión'))

    const { result } = renderHook(() => usePuntos())
    await waitFor(() => expect(result.current.cargando).toBe(false))

    let ok = true
    await act(async () => {
      ok = await result.current.borrarPunto('1')
    })

    expect(ok).toBe(false)
    expect(result.current.error).toBe('Sin conexión')
    expect(result.current.puntos).toHaveLength(2)
  })
})
