import { useEffect } from 'react'
import { LoaderCircle, Trash2, TriangleAlert, X } from 'lucide-react'

interface Props {
  abierto: boolean
  categoria: string
  cantidadPuntos: number
  eliminando: boolean
  error: string | null
  onCancelar: () => void
  onConfirmar: () => void
}

export function ModalConfirmarEliminacion({
  abierto,
  categoria,
  cantidadPuntos,
  eliminando,
  error,
  onCancelar,
  onConfirmar,
}: Props) {
  useEffect(() => {
    if (!abierto) return

    function manejarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !eliminando) onCancelar()
    }

    window.addEventListener('keydown', manejarTecla)
    return () => window.removeEventListener('keydown', manejarTecla)
  }, [abierto, eliminando, onCancelar])

  if (!abierto) return null

  return (
    <div
      className="absolute inset-0 z-[2000] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Cancelar eliminación"
        onClick={() => !eliminando && onCancelar()}
        className="absolute inset-0 h-full w-full cursor-default bg-ink/55 backdrop-blur-sm"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-confirmar-eliminacion"
        aria-describedby="detalle-confirmar-eliminacion"
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/70 bg-white/95 p-5 shadow-[0_24px_70px_rgba(6,6,6,0.35)] backdrop-blur-xl"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
            <TriangleAlert size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="titulo-confirmar-eliminacion"
              className="font-display text-base font-bold tracking-tight"
            >
              Eliminar POI
            </h2>
            <button
              type="button"
              onClick={onCancelar}
              disabled={eliminando}
              aria-label="Cerrar"
              className="absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-lg text-ink-soft transition hover:bg-mist hover:text-ink active:bg-onyx active:text-white disabled:opacity-50"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <p
          id="detalle-confirmar-eliminacion"
          className="mt-4 text-sm leading-relaxed text-ink"
        >
          ¿Eliminar el POI <strong>“{categoria}”</strong>?
        </p>
        <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
          Se eliminarán también{' '}
          <strong>
            {cantidadPuntos}{' '}
            {cantidadPuntos === 1 ? 'punto registrado' : 'puntos registrados'}
          </strong>{' '}
          en esta categoría. Esta acción no se puede deshacer.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onConfirmar}
            disabled={eliminando}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 active:bg-onyx disabled:opacity-60"
          >
            {eliminando ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            {eliminando ? 'Eliminando...' : 'Eliminar'}
          </button>
          <button
            type="button"
            onClick={onCancelar}
            disabled={eliminando}
            className="rounded-xl border border-[#DCE6E9] px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-mist active:bg-onyx active:text-white disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
