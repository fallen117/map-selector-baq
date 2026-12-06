import { useCallback, useEffect, useRef, useState } from 'react'
import type { Coordenadas } from '../types/mapa.types'

export interface UbicacionDispositivo extends Coordenadas {
  precision: number
  rumbo: number | null
}

interface EstadoUbicacion {
  ubicacion: UbicacionDispositivo | null
  siguiendo: boolean
  error: string | null
  permiso: 'inactivo' | 'solicitando' | 'concedido' | 'denegado' | 'no-disponible'
}

const ESTADO_INICIAL: EstadoUbicacion = {
  ubicacion: null,
  siguiendo: false,
  error: null,
  permiso: 'inactivo',
}

function mensajeGeolocalizacion(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Activa el permiso de ubicación del navegador para ver tu posición.'
    case error.POSITION_UNAVAILABLE:
      return 'No se pudo obtener la ubicación del dispositivo.'
    case error.TIMEOUT:
      return 'La ubicación tardó demasiado en responder.'
    default:
      return 'No se pudo obtener la ubicación.'
  }
}

export function useUbicacion() {
  const [estado, setEstado] = useState<EstadoUbicacion>(ESTADO_INICIAL)
  const watcherRef = useRef<number | null>(null)

  const detener = useCallback(() => {
    if (watcherRef.current !== null) {
      navigator.geolocation.clearWatch(watcherRef.current)
      watcherRef.current = null
    }
    setEstado((previo) => ({ ...previo, siguiendo: false }))
  }, [])

  const iniciar = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setEstado({
        ubicacion: null,
        siguiendo: false,
        error: 'Este navegador no soporta geolocalización.',
        permiso: 'no-disponible',
      })
      return
    }

    if (watcherRef.current !== null) {
      navigator.geolocation.clearWatch(watcherRef.current)
      watcherRef.current = null
    }

    setEstado((previo) => ({
      ...previo,
      siguiendo: true,
      error: null,
      permiso: 'solicitando',
    }))

    watcherRef.current = navigator.geolocation.watchPosition(
      (posicion) => {
        setEstado({
          ubicacion: {
            lat: posicion.coords.latitude,
            lng: posicion.coords.longitude,
            precision: posicion.coords.accuracy,
            rumbo:
              typeof posicion.coords.heading === 'number' &&
              Number.isFinite(posicion.coords.heading)
                ? posicion.coords.heading
                : null,
          },
          siguiendo: true,
          error: null,
          permiso: 'concedido',
        })
      },
      (error) => {
        setEstado((previo) => ({
          ...previo,
          siguiendo: error.code !== error.PERMISSION_DENIED,
          error: mensajeGeolocalizacion(error),
          permiso:
            error.code === error.PERMISSION_DENIED ? 'denegado' : previo.permiso,
        }))
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      },
    )
  }, [])

  useEffect(() => {
    return () => {
      if (watcherRef.current !== null) {
        navigator.geolocation.clearWatch(watcherRef.current)
      }
    }
  }, [])

  return {
    ...estado,
    iniciar,
    detener,
  }
}
