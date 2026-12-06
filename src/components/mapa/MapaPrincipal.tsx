import type { Map as LeafletMap } from 'leaflet'
import { Crosshair, LocateFixed } from 'lucide-react'
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  ZoomControl,
} from 'react-leaflet'
import { OPCIONES_MAPA } from '../../config/mapaConfig'
import type { Coordenadas, PuntoInteres } from '../../types/mapa.types'
import { crearIconoPin } from '../../utils/iconosLeaflet'
import { ManejadorClics } from './ManejadorClics'
import { MarcadorCustom } from './MarcadorCustom'

interface Props {
  puntos: PuntoInteres[]
  coordenadasTemporales: Coordenadas | null
  puntoResaltado: string | null
  ubicacionActual: { lat: number; lng: number; precision: number } | null
  siguiendoUbicacion: boolean
  errorUbicacion: string | null
  onClicMapa: (coordenadas: Coordenadas) => void
  onMapaListo: (mapa: LeafletMap) => void
  onSeleccionar: (punto: PuntoInteres) => void
  onCentrar: () => void
  onIrAMiUbicacion: () => void
}

export function MapaPrincipal({
  puntos,
  coordenadasTemporales,
  puntoResaltado,
  ubicacionActual,
  siguiendoUbicacion,
  errorUbicacion,
  onClicMapa,
  onMapaListo,
  onSeleccionar,
  onCentrar,
  onIrAMiUbicacion,
}: Props) {
  const iconoTemporal = crearIconoPin('#F2B544', 'MapPin', true)

  return (
    <div className="relative h-full w-full">
      <MapContainer
        {...OPCIONES_MAPA}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="topright" />

        <ManejadorClics onClic={onClicMapa} onMapaListo={onMapaListo} />

        {puntos.map((punto) => (
          <MarcadorCustom
            key={punto.id}
            punto={punto}
            resaltado={punto.id === puntoResaltado}
            onSeleccionar={onSeleccionar}
          />
        ))}

        {coordenadasTemporales && (
          <Marker
            position={[coordenadasTemporales.lat, coordenadasTemporales.lng]}
            icon={iconoTemporal}
          />
        )}

        {ubicacionActual && (
          <>
            <Circle
              center={[ubicacionActual.lat, ubicacionActual.lng]}
              radius={Math.max(ubicacionActual.precision, 12)}
              pathOptions={{
                color: '#2563eb',
                fillColor: '#3b82f6',
                fillOpacity: 0.12,
                weight: 1,
              }}
            />
            <CircleMarker
              center={[ubicacionActual.lat, ubicacionActual.lng]}
              radius={8}
              pathOptions={{
                color: '#ffffff',
                fillColor: '#2563eb',
                fillOpacity: 1,
                weight: 3,
              }}
            />
          </>
        )}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-5 right-4 z-[1100] flex flex-col items-end gap-2">
        {errorUbicacion && (
          <div className="pointer-events-auto max-w-[260px] rounded-lg border border-red-200 bg-white/95 px-3 py-2 text-[11px] leading-relaxed text-red-700 shadow-md">
            {errorUbicacion}
          </div>
        )}
        <div className="rounded-lg bg-white/95 px-3 py-2 font-data text-[11px] text-ink-soft shadow-md">
          {coordenadasTemporales
            ? `${coordenadasTemporales.lat.toFixed(5)} · ${coordenadasTemporales.lng.toFixed(5)}`
            : ubicacionActual
              ? `Mi ubicación · ${ubicacionActual.lat.toFixed(5)} · ${ubicacionActual.lng.toFixed(5)}`
              : 'Clic para ubicar'}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onIrAMiUbicacion}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold shadow-lg transition ${
              siguiendoUbicacion
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-white text-ink hover:bg-zinc-100'
            }`}
            aria-pressed={siguiendoUbicacion}
            title="Mostrar mi ubicación en tiempo real"
          >
            <LocateFixed size={15} /> Mi ubicación
          </button>
          <button
            type="button"
            onClick={onCentrar}
            className="flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-[#233f51] active:bg-onyx"
          >
            <Crosshair size={15} /> Centrar vista
          </button>
        </div>
      </div>
    </div>
  )
}
