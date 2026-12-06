import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { PantallaAcceso } from './components/auth/PantallaAcceso'
import { PanelLateral } from './components/layout/PanelLateral'
import { MapaPrincipal } from './components/mapa/MapaPrincipal'
import { ModalConfirmarEliminacion } from './components/sidebar/ModalConfirmarEliminacion'
import { todasLasCategorias } from './config/categorias'
import { useCategorias } from './hooks/useCategorias'
import { useMapa } from './hooks/useMapa'
import { usePuntos } from './hooks/usePuntos'
import { useSesion } from './hooks/useSesion'
import { useUbicacion } from './hooks/useUbicacion'
import type { DatosCategoriaPersonalizada } from './services/categoriasService'
import type { Cuenta } from './services/cuentasService'
import type { Coordenadas, NuevoPunto, PuntoInteres } from './types/mapa.types'

const ModalCategoriaPersonalizada = lazy(() =>
  import('./components/sidebar/ModalCategoriaPersonalizada').then((modulo) => ({
    default: modulo.ModalCategoriaPersonalizada,
  })),
)

interface PropsAplicacion {
  cuenta: Cuenta
  onCerrarSesion: () => void
}

function AplicacionMapa({ cuenta, onCerrarSesion }: PropsAplicacion) {
  const datos = usePuntos()
  const mapa = useMapa()
  const categoriasDatos = useCategorias()
  const ubicacion = useUbicacion()
  const ultimoFocoUbicacion = useRef<string | null>(null)
  const [puntoEnEdicion, setPuntoEnEdicion] = useState<PuntoInteres | null>(null)
  const [modalPersonalizado, setModalPersonalizado] = useState(false)
  const [confirmandoEliminacion, setConfirmandoEliminacion] = useState(false)
  const [categoriaAEliminar, setCategoriaAEliminar] = useState<string | null>(null)
  const [eliminandoCategoria, setEliminandoCategoria] = useState(false)
  const [errorEliminacion, setErrorEliminacion] = useState<string | null>(null)
  const [vistaMovil, setVistaMovil] = useState<'panel' | 'mapa'>('mapa')

  useEffect(() => {
    if (!ubicacion.siguiendo || !ubicacion.ubicacion) return
    const clave = `${ubicacion.ubicacion.lat.toFixed(5)}:${ubicacion.ubicacion.lng.toFixed(5)}`
    if (ultimoFocoUbicacion.current === clave) return
    const primeraVez = ultimoFocoUbicacion.current === null
    ultimoFocoUbicacion.current = clave
    if (primeraVez) {
      mapa.volarA(ubicacion.ubicacion, 17)
    } else {
      mapa.panearA(ubicacion.ubicacion)
    }
  }, [ubicacion.siguiendo, ubicacion.ubicacion, mapa.volarA, mapa.panearA])

  const categorias = useMemo(
    () => todasLasCategorias(),
    [categoriasDatos.categorias],
  )

  async function manejarGuardar(nuevo: NuevoPunto) {
    if (puntoEnEdicion) {
      const actualizado = await datos.editarPunto(puntoEnEdicion.id, nuevo)
      setPuntoEnEdicion(null)
      mapa.resaltarPunto(actualizado.id)
      mapa.volarA(
        { lat: actualizado.latitud, lng: actualizado.longitud },
        15,
      )
      return
    }

    const creado = await datos.guardarPunto(nuevo)
    mapa.limpiarCoordenadas()
    mapa.resaltarPunto(creado.id)
    mapa.volarA({ lat: creado.latitud, lng: creado.longitud }, 15)
  }

  async function manejarCrearCategoria(datos: DatosCategoriaPersonalizada) {
    await categoriasDatos.crear(datos)
  }

  async function manejarEliminarCategoria() {
    const nombre = categoriaAEliminar
    if (!nombre || eliminandoCategoria) return

    const idsAfectados = new Set(
      datos.puntos
        .filter((punto) => punto.categoria?.nombre === nombre)
        .map((punto) => punto.id),
    )

    setEliminandoCategoria(true)
    setErrorEliminacion(null)
    try {
      await categoriasDatos.eliminar(nombre)
      datos.setCategoriaActiva(null)
      await datos.recargar()
      if (puntoEnEdicion && idsAfectados.has(puntoEnEdicion.id)) {
        setPuntoEnEdicion(null)
      }
      if (mapa.puntoResaltado && idsAfectados.has(mapa.puntoResaltado)) {
        mapa.resaltarPunto(null)
      }
      setConfirmandoEliminacion(false)
      setCategoriaAEliminar(null)
    } catch (err) {
      setErrorEliminacion(
        err instanceof Error ? err.message : 'No se pudo eliminar el POI.',
      )
    } finally {
      setEliminandoCategoria(false)
    }
  }

  function manejarSeleccionar(punto: PuntoInteres) {
    mapa.resaltarPunto(punto.id)
    mapa.volarA({ lat: punto.latitud, lng: punto.longitud })
    setVistaMovil('mapa')
  }

  function manejarClicMapa(coordenadas: Coordenadas) {
    setPuntoEnEdicion(null)
    mapa.seleccionarCoordenadas(coordenadas)
    setVistaMovil('panel')
  }

  function manejarIrAMiUbicacion() {
    if (ubicacion.siguiendo) {
      ubicacion.detener()
      return
    }
    ultimoFocoUbicacion.current = null
    if (ubicacion.ubicacion) {
      mapa.volarA(ubicacion.ubicacion, 17)
    }
    ubicacion.iniciar()
  }

  function manejarEditar(punto: PuntoInteres) {
    mapa.limpiarCoordenadas()
    setPuntoEnEdicion(punto)
    setVistaMovil('panel')
  }

  async function manejarEliminar(id: string): Promise<boolean> {
    const eliminado = await datos.borrarPunto(id)
    if (!eliminado) return false

    if (puntoEnEdicion?.id === id) setPuntoEnEdicion(null)
    if (mapa.puntoResaltado === id) mapa.resaltarPunto(null)
    return true
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-white md:h-screen md:flex-row">
      <div className="z-20 shrink-0 border-b border-black/10 bg-white px-3 py-2 md:hidden">
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-black/10 bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setVistaMovil('panel')}
            aria-pressed={vistaMovil === 'panel'}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              vistaMovil === 'panel'
                ? 'bg-ink text-white shadow-sm'
                : 'text-ink/65 hover:bg-white'
            }`}
          >
            Panel
          </button>
          <button
            type="button"
            onClick={() => setVistaMovil('mapa')}
            aria-pressed={vistaMovil === 'mapa'}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              vistaMovil === 'mapa'
                ? 'bg-ink text-white shadow-sm'
                : 'text-ink/65 hover:bg-white'
            }`}
          >
            Mapa
          </button>
        </div>
        {mapa.coordenadasTemporales && vistaMovil === 'mapa' && (
          <p className="mt-2 text-[11px] text-ink-soft">
            Punto seleccionado. Completa los datos en el panel.
          </p>
        )}
      </div>

      <PanelLateral
        usuario={cuenta.usuario}
        onCerrarSesion={onCerrarSesion}
        puntos={datos.puntosFiltrados}
        categorias={categorias}
        cargando={datos.cargando}
        error={datos.error}
        termino={datos.termino}
        categoriaActiva={datos.categoriaActiva}
        coordenadasTemporales={mapa.coordenadasTemporales}
        puntoEnEdicion={puntoEnEdicion}
        hayFiltros={Boolean(datos.termino.trim() || datos.categoriaActiva)}
        onTermino={datos.setTermino}
        onCategoria={datos.setCategoriaActiva}
        onLimpiarFiltros={datos.limpiarFiltros}
        onReintentar={() => void datos.recargar()}
        onCancelar={mapa.limpiarCoordenadas}
        onCancelarEdicion={() => setPuntoEnEdicion(null)}
        onGuardar={manejarGuardar}
        onAbrirPersonalizado={() => setModalPersonalizado(true)}
        onPedirEliminacionCategoria={() => {
          setErrorEliminacion(null)
          setCategoriaAEliminar(datos.categoriaActiva)
          setConfirmandoEliminacion(true)
        }}
        onSeleccionar={manejarSeleccionar}
        onEditar={manejarEditar}
        onEliminar={manejarEliminar}
        className={vistaMovil === 'panel' ? 'flex' : 'hidden md:flex'}
      />

      <main
        className={`relative min-h-0 flex-1 ${
          vistaMovil === 'mapa' ? 'flex' : 'hidden md:flex'
        }`}
      >
        <MapaPrincipal
          puntos={datos.puntosFiltrados}
          coordenadasTemporales={mapa.coordenadasTemporales}
          puntoResaltado={mapa.puntoResaltado}
          ubicacionActual={ubicacion.ubicacion}
          siguiendoUbicacion={ubicacion.siguiendo}
          errorUbicacion={ubicacion.error}
          onClicMapa={manejarClicMapa}
          onMapaListo={mapa.registrarMapa}
          onSeleccionar={manejarSeleccionar}
          onCentrar={mapa.centrarVista}
          onIrAMiUbicacion={manejarIrAMiUbicacion}
        />

        {modalPersonalizado && (
          <Suspense fallback={null}>
            <ModalCategoriaPersonalizada
              abierto
              nombresExistentes={categorias.map((categoria) => categoria.nombre)}
              onCerrar={() => setModalPersonalizado(false)}
              onCrear={manejarCrearCategoria}
            />
          </Suspense>
        )}

        <ModalConfirmarEliminacion
          abierto={confirmandoEliminacion}
          categoria={categoriaAEliminar ?? ''}
          cantidadPuntos={datos.puntos.filter(
            (punto) => punto.categoria?.nombre === categoriaAEliminar,
          ).length}
          eliminando={eliminandoCategoria}
          error={errorEliminacion}
          onCancelar={() => {
            setConfirmandoEliminacion(false)
            setCategoriaAEliminar(null)
            setErrorEliminacion(null)
          }}
          onConfirmar={() => void manejarEliminarCategoria()}
        />
      </main>
    </div>
  )
}

function App() {
  const sesion = useSesion()

  if (sesion.cargando) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#050505] text-white">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle size={26} className="animate-spin text-white/60" />
          <p className="font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
            Restaurando sesión
          </p>
        </div>
      </div>
    )
  }

  if (!sesion.cuenta) {
    return (
      <PantallaAcceso
        onIniciarSesion={sesion.iniciarSesion}
        onRegistrarCuenta={sesion.registrarCuenta}
        errorInicial={sesion.error}
      />
    )
  }

  return (
    <AplicacionMapa
      key={sesion.cuenta.id}
      cuenta={sesion.cuenta}
      onCerrarSesion={() => {
        void sesion.cerrarSesion().catch(() => {
          // La sesión local se limpia incluso si falla la petición de salida.
        })
      }}
    />
  )
}

export default App
