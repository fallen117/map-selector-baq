import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../config/supabase'
import {
  cerrarSesion as cerrarSesionServicio,
  cuentaDesdeSesion,
  iniciarSesion as iniciarSesionServicio,
  obtenerSesion,
  registrarCuenta as registrarCuentaServicio,
  type Cuenta,
  type ResultadoRegistro,
} from '../services/cuentasService'

export function useSesion() {
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let activo = true

    const inicializar = async () => {
      try {
        const sesion = await obtenerSesion()
        if (activo) setCuenta(cuentaDesdeSesion(sesion))
      } catch (err) {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo recuperar la sesión.',
          )
        }
      } finally {
        if (activo) setCargando(false)
      }
    }

    void inicializar()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      if (!activo) return
      setCuenta(cuentaDesdeSesion(sesion))
      setCargando(false)
      if (sesion) setError(null)
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  const iniciarSesion = useCallback(async (usuario: string, clave: string) => {
    setError(null)
    const siguienteCuenta = await iniciarSesionServicio(usuario, clave)
    setCuenta(siguienteCuenta)
    return siguienteCuenta
  }, [])

  const registrarCuenta = useCallback(
    async (usuario: string, clave: string): Promise<ResultadoRegistro> => {
      setError(null)
      const resultado = await registrarCuentaServicio(usuario, clave)
      if (resultado.cuenta) setCuenta(resultado.cuenta)
      return resultado
    },
    [],
  )

  const cerrarSesion = useCallback(async () => {
    setError(null)
    try {
      await cerrarSesionServicio()
    } finally {
      setCuenta(null)
    }
  }, [])

  return {
    cuenta,
    cargando,
    error,
    iniciarSesion,
    registrarCuenta,
    cerrarSesion,
  }
}
