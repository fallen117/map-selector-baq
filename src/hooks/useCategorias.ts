import { useCallback, useEffect, useRef, useState } from 'react'
import { registrarCategorias, reiniciarCategorias } from '../config/categorias'
import {
  crearCategoriaPersonalizada,
  eliminarCategoriaConPuntos,
  obtenerCategorias,
  type CategoriaFila,
  type DatosCategoriaPersonalizada,
} from '../services/categoriasService'

export function useCategorias() {
  const [categorias, setCategorias] = useState<CategoriaFila[]>([])
  const referencia = useRef<CategoriaFila[]>([])

  const sincronizar = useCallback((filas: CategoriaFila[]) => {
    referencia.current = filas
    registrarCategorias(filas)
    setCategorias(filas)
  }, [])

  useEffect(() => {
    let activo = true

    void obtenerCategorias()
      .then((filas) => {
        if (activo) sincronizar(filas)
      })
      .catch(() => {
        // Si falla la carga, el catálogo de respaldo sigue funcionando.
      })

    return () => {
      activo = false
      // El catálogo es global en memoria: al salir de la cuenta no debe
      // filtrarse el catálogo de otra sesión en el siguiente inicio.
      reiniciarCategorias()
    }
  }, [sincronizar])

  const crear = useCallback(
    async (datos: DatosCategoriaPersonalizada) => {
      const fila = await crearCategoriaPersonalizada(datos)
      sincronizar([...referencia.current, fila])
      return fila
    },
    [sincronizar],
  )

  const eliminar = useCallback(
    async (nombre: string) => {
      await eliminarCategoriaConPuntos(nombre)
      sincronizar(referencia.current.filter((fila) => fila.nombre !== nombre))
    },
    [sincronizar],
  )

  return { categorias, crear, eliminar }
}
