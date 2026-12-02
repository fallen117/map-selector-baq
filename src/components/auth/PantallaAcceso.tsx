import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { RUTAS_IMAGENES } from '../../config/imagenes'
import { CIUDAD } from '../../config/mapaConfig'
import {
  validarClave,
  validarUsuario,
  type ResultadoRegistro,
} from '../../services/cuentasService'
import LightPillar from '../LightPillar'

type Modo = 'acceso' | 'registro'

interface Props {
  onIniciarSesion: (usuario: string, clave: string) => Promise<unknown>
  onRegistrarCuenta: (
    usuario: string,
    clave: string,
  ) => Promise<ResultadoRegistro>
  errorInicial?: string | null
}

export function PantallaAcceso({
  onIniciarSesion,
  onRegistrarCuenta,
  errorInicial = null,
}: Props) {
  const [modo, setModo] = useState<Modo>('acceso')
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [intentado, setIntentado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(errorInicial)
  const [mensaje, setMensaje] = useState<string | null>(null)

  useEffect(() => {
    if (errorInicial) setError(errorInicial)
  }, [errorInicial])

  const errorUsuario = intentado ? validarUsuario(usuario) : null
  const errorClave = intentado ? validarClave(clave) : null
  const errorConfirmacion =
    intentado && modo === 'registro' && clave !== confirmacion
      ? 'Las contraseñas no coinciden.'
      : null

  function cambiarModo(siguiente: Modo) {
    if (enviando || siguiente === modo) return
    setModo(siguiente)
    setIntentado(false)
    setError(null)
    setMensaje(null)
    setClave('')
    setConfirmacion('')
    setVerClave(false)
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando) return

    const falloUsuario = validarUsuario(usuario)
    const falloClave = validarClave(clave)
    const falloConfirmacion =
      modo === 'registro' && clave !== confirmacion
        ? 'Las contraseñas no coinciden.'
        : null

    setIntentado(true)
    setError(null)
    setMensaje(null)

    if (falloUsuario || falloClave || falloConfirmacion) return

    setEnviando(true)
    try {
      if (modo === 'acceso') {
        await onIniciarSesion(usuario, clave)
      } else {
        const resultado = await onRegistrarCuenta(usuario, clave)
        if (resultado.requiereConfirmacion) {
          setMensaje(
            'La cuenta se creó, pero Supabase todavía exige confirmar el correo interno. Inicia sesión cuando la confirmación esté desactivada.',
          )
          setModo('acceso')
          setIntentado(false)
          setClave('')
          setConfirmacion('')
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar la operación.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="pantalla-acceso relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#030303] px-4 py-8 text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <LightPillar
          topColor="#000000"
          bottomColor="#242424"
          intensity={1.2}
          glowAmount={0.004}
          bloom={0.7}
          pillarWidth={5}
          pillarHeight={0.26}
          pillarRotation={-90}
          rotationSpeed={0.3}
          interactive={false}
          clickPulse={false}
          intro
          quality="high"
          resolution={1.54}
          mixBlendMode="screen"
          twist={0.35}
          style={{ pointerEvents: 'none' }}
        />
      </div>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(255,255,255,0.055), transparent 32%), radial-gradient(circle at 82% 88%, rgba(255,255,255,0.03), transparent 30%), linear-gradient(90deg, rgba(3,3,3,0.93) 0%, rgba(3,3,3,0.52) 48%, rgba(3,3,3,0.96) 100%)',
        }}
        aria-hidden="true"
      />

      <main className="relative z-10 grid w-full max-w-5xl items-stretch gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden min-h-[560px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.025] p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-14 items-center overflow-hidden rounded-xl bg-zinc-200 px-2 shadow-[0_12px_30px_rgba(0,0,0,0.55)]">
                <img
                  src={RUTAS_IMAGENES.logoAplicacion}
                  alt={`Logo de ${CIUDAD.nombre}`}
                  className="h-full w-auto max-w-[120px] object-contain"
                />
              </span>
              <div>
                <p className="font-display text-xl font-bold leading-none tracking-tight">
                  {CIUDAD.nombre}
                </p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
                  {CIUDAD.subtitulo}
                </p>
              </div>
            </div>

            <p className="mt-12 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
              <ShieldCheck size={13} className="text-white/45" />
              Mapa privado por cuenta
            </p>
            <h1 className="mt-5 max-w-md font-display text-4xl font-bold leading-[1.05] tracking-tight">
              Tu mapa, tus puntos,
              <span className="block text-white/40">tu propia capa.</span>
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/50">
              Crea una cuenta para registrar puntos, organizar tus POI y
              mantener cada cambio separado del resto de usuarios.
            </p>
          </div>

          <ul className="mt-10 space-y-3 text-sm text-white/60">
            <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5">
              <Layers3 size={17} className="mt-0.5 shrink-0 text-white/70" />
              <span>Cada cuenta empieza con el mapa vacío y sus propias categorías.</span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5">
              <LockKeyhole size={17} className="mt-0.5 shrink-0 text-white/45" />
              <span>Lo que crees o elimines no modifica los datos de otra cuenta.</span>
            </li>
            <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/25 p-3.5">
              <KeyRound size={17} className="mt-0.5 shrink-0 text-white/35" />
              <span>Acceso con usuario y contraseña. Sin correo ni redes sociales.</span>
            </li>
          </ul>
        </section>

        <section className="relative overflow-hidden rounded-[28px] border border-white/10 bg-linear-to-b from-white/[0.055] to-white/[0.015] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:p-7">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-white/[0.045] blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-white/[0.025] blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex h-11 items-center overflow-hidden rounded-xl bg-zinc-200 px-1.5">
                <img
                  src={RUTAS_IMAGENES.logoAplicacion}
                  alt={`Logo de ${CIUDAD.nombre}`}
                  className="h-full w-auto max-w-[98px] object-contain"
                />
              </span>
              <div>
                <p className="font-display text-lg font-bold leading-none">
                  {CIUDAD.nombre}
                </p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                  {CIUDAD.subtitulo}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-black/40 p-1 lg:mt-0">
              <button
                type="button"
                onClick={() => cambiarModo('acceso')}
                aria-pressed={modo === 'acceso'}
                className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  modo === 'acceso'
                    ? 'bg-zinc-100 text-ink shadow-sm'
                    : 'text-white/45 hover:bg-white/[0.06] hover:text-white/80'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => cambiarModo('registro')}
                aria-pressed={modo === 'registro'}
                className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  modo === 'registro'
                    ? 'bg-zinc-100 text-ink shadow-sm'
                    : 'text-white/45 hover:bg-white/[0.06] hover:text-white/80'
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <div className="mt-6">
              <p className="font-data text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                {modo === 'acceso' ? 'Bienvenido de vuelta' : 'Nueva cuenta'}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">
                {modo === 'acceso' ? 'Entra a tu mapa' : 'Crea tu espacio privado'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/45">
                {modo === 'acceso'
                  ? 'Usa el usuario y la contraseña con los que registraste tu cuenta.'
                  : 'Al registrarte empiezas con el mapa vacío y tus categorías base.'}
              </p>
            </div>

            <form onSubmit={manejarEnvio} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="usuario-cuenta"
                  className="text-xs font-semibold text-white/75"
                >
                  Usuario
                </label>
                <div className="relative mt-1.5">
                  <UserRound
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                  />
                  <input
                    id="usuario-cuenta"
                    name="usuario"
                    value={usuario}
                    onChange={(evento) => setUsuario(evento.target.value)}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={30}
                    placeholder="ej. maria.gomez"
                    aria-invalid={Boolean(errorUsuario)}
                    disabled={enviando}
                    className={`w-full rounded-xl border bg-black/45 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-white/25 focus:outline-none disabled:opacity-60 ${
                      errorUsuario
                        ? 'border-red-400/70 focus:border-red-400 focus:ring-2 focus:ring-red-400/15'
                        : 'border-white/10 focus:border-white/35 focus:ring-2 focus:ring-white/10'
                    }`}
                  />
                </div>
                {errorUsuario && (
                  <p className="mt-1 text-[11px] text-red-300">{errorUsuario}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="clave-cuenta"
                  className="text-xs font-semibold text-white/75"
                >
                  Contraseña
                </label>
                <div className="relative mt-1.5">
                  <LockKeyhole
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                  />
                  <input
                    id="clave-cuenta"
                    name="clave"
                    type={verClave ? 'text' : 'password'}
                    value={clave}
                    onChange={(evento) => setClave(evento.target.value)}
                    autoComplete={
                      modo === 'acceso' ? 'current-password' : 'new-password'
                    }
                    placeholder="Mínimo 6 caracteres"
                    aria-invalid={Boolean(errorClave)}
                    disabled={enviando}
                    className={`w-full rounded-xl border bg-black/45 py-2.5 pl-9 pr-11 text-sm text-white placeholder:text-white/25 focus:outline-none disabled:opacity-60 ${
                      errorClave
                        ? 'border-red-400/70 focus:border-red-400 focus:ring-2 focus:ring-red-400/15'
                        : 'border-white/10 focus:border-white/35 focus:ring-2 focus:ring-white/10'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setVerClave((valor) => !valor)}
                    aria-label={
                      verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-white/40 transition hover:bg-white/[0.08] hover:text-white/80"
                  >
                    {verClave ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errorClave && (
                  <p className="mt-1 text-[11px] text-red-300">{errorClave}</p>
                )}
              </div>

              {modo === 'registro' && (
                <div>
                  <label
                    htmlFor="confirmacion-cuenta"
                    className="text-xs font-semibold text-white/75"
                  >
                    Confirmar contraseña
                  </label>
                  <div className="relative mt-1.5">
                    <LockKeyhole
                      size={16}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                    />
                    <input
                      id="confirmacion-cuenta"
                      name="confirmacion"
                      type={verClave ? 'text' : 'password'}
                      value={confirmacion}
                      onChange={(evento) => setConfirmacion(evento.target.value)}
                      autoComplete="new-password"
                      placeholder="Repite la contraseña"
                      aria-invalid={Boolean(errorConfirmacion)}
                      disabled={enviando}
                      className={`w-full rounded-xl border bg-black/45 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-white/25 focus:outline-none disabled:opacity-60 ${
                        errorConfirmacion
                          ? 'border-red-400/70 focus:border-red-400 focus:ring-2 focus:ring-red-400/15'
                          : 'border-white/10 focus:border-white/35 focus:ring-2 focus:ring-white/10'
                      }`}
                    />
                  </div>
                  {errorConfirmacion && (
                    <p className="mt-1 text-[11px] text-red-300">
                      {errorConfirmacion}
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-300/30 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                >
                  {error}
                </p>
              )}

              {mensaje && (
                <p
                  role="status"
                  className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs leading-relaxed text-white/65"
                >
                  {mensaje}
                </p>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-ink shadow-[0_14px_40px_rgba(255,255,255,0.08)] transition hover:bg-white active:bg-zinc-200 disabled:opacity-60"
              >
                {enviando ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <ArrowRight
                    size={17}
                    className="transition group-hover:translate-x-0.5"
                  />
                )}
                {enviando
                  ? modo === 'acceso'
                    ? 'Entrando...'
                    : 'Creando cuenta...'
                  : modo === 'acceso'
                    ? 'Entrar al mapa'
                    : 'Crear mi cuenta'}
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-white/35">
              Tu sesión se guarda de forma segura en este dispositivo. Las
              contraseñas nunca se almacenan en el mapa.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
