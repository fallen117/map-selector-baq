import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../config/supabase'

/**
 * Las cuentas se identifican con usuario y contraseña, sin correo visible.
 * Supabase Auth exige un correo como identificador interno, por eso usamos
 * `example.com`, un dominio reservado que nunca recibe mensajes reales.
 */
export const DOMINIO_CORREO_INTERNO = 'example.com'
export const USUARIO_REGEX = /^[A-Za-z0-9._-]{3,30}$/
export const CLAVE_MINIMA = 6

export interface Cuenta {
  id: string
  usuario: string
}

export interface ResultadoRegistro {
  cuenta: Cuenta | null
  requiereConfirmacion: boolean
}

export function normalizarUsuario(usuario: string): string {
  return usuario.trim()
}

export function correoParaUsuario(usuario: string): string {
  return `${normalizarUsuario(usuario).toLowerCase()}@${DOMINIO_CORREO_INTERNO}`
}

export function validarUsuario(usuario: string): string | null {
  const normalizado = normalizarUsuario(usuario)
  if (!normalizado) return 'Escribe un usuario.'
  if (!USUARIO_REGEX.test(normalizado)) {
    return 'Usa entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo.'
  }
  return null
}

export function validarClave(clave: string): string | null {
  if (!clave) return 'Escribe una contraseña.'
  if (clave.length < CLAVE_MINIMA) {
    return `La contraseña debe tener al menos ${CLAVE_MINIMA} caracteres.`
  }
  return null
}

function usuarioDesdeUsuario(user: User): string {
  const metadata = user.user_metadata as { usuario?: unknown } | null
  if (typeof metadata?.usuario === 'string' && metadata.usuario.trim()) {
    return metadata.usuario.trim()
  }

  return user.email?.split('@')[0] ?? 'Cuenta'
}

export function cuentaDesdeSesion(sesion: Session | null): Cuenta | null {
  if (!sesion?.user) return null
  return {
    id: sesion.user.id,
    usuario: usuarioDesdeUsuario(sesion.user),
  }
}

function mensajeDeError(mensaje: string, contexto: 'registro' | 'acceso'): string {
  const texto = mensaje.toLowerCase()

  if (texto.includes('invalid login credentials')) {
    return 'Usuario o contraseña incorrectos.'
  }
  if (texto.includes('email not confirmed')) {
    return 'La cuenta todavía requiere confirmación de correo en Supabase.'
  }
  if (texto.includes('user already registered') || texto.includes('already registered')) {
    return 'Ese usuario ya está registrado. Inicia sesión.'
  }
  if (texto.includes('password should be at least')) {
    return `La contraseña debe tener al menos ${CLAVE_MINIMA} caracteres.`
  }
  if (texto.includes('rate limit') || texto.includes('too many requests')) {
    return 'Demasiados intentos. Espera un momento y vuelve a intentarlo.'
  }
  if (texto.includes('database error saving new user')) {
    return 'No se pudo preparar la cuenta en la base de datos. Inténtalo de nuevo.'
  }
  if (texto.includes('email address') && texto.includes('invalid')) {
    return 'No se pudo generar el identificador interno de la cuenta.'
  }

  return contexto === 'registro'
    ? 'No se pudo crear la cuenta. Inténtalo de nuevo.'
    : 'No se pudo iniciar sesión. Inténtalo de nuevo.'
}

export async function registrarCuenta(
  usuario: string,
  clave: string,
): Promise<ResultadoRegistro> {
  const usuarioNormalizado = normalizarUsuario(usuario)
  const errorUsuario = validarUsuario(usuarioNormalizado)
  if (errorUsuario) throw new Error(errorUsuario)

  const errorClave = validarClave(clave)
  if (errorClave) throw new Error(errorClave)

  const correo = correoParaUsuario(usuarioNormalizado)
  const { data, error } = await supabase.auth.signUp({
    email: correo,
    password: clave,
    options: {
      data: { usuario: usuarioNormalizado },
    },
  })

  if (error) {
    throw new Error(mensajeDeError(error.message, 'registro'))
  }

  if (data.user?.identities && data.user.identities.length === 0) {
    throw new Error('Ese usuario ya está registrado. Inicia sesión.')
  }

  const cuenta = cuentaDesdeSesion(data.session)
  if (cuenta) {
    return { cuenta, requiereConfirmacion: false }
  }

  // Si la confirmación por correo está activa, intentamos iniciar sesión.
  // Con `mailer_autoconfirm` desactivado esto devuelve un error claro.
  const acceso = await supabase.auth.signInWithPassword({
    email: correo,
    password: clave,
  })

  if (!acceso.error) {
    return {
      cuenta: cuentaDesdeSesion(acceso.data.session),
      requiereConfirmacion: false,
    }
  }

  return { cuenta: null, requiereConfirmacion: true }
}

export async function iniciarSesion(
  usuario: string,
  clave: string,
): Promise<Cuenta> {
  const usuarioNormalizado = normalizarUsuario(usuario)
  const errorUsuario = validarUsuario(usuarioNormalizado)
  if (errorUsuario) throw new Error(errorUsuario)

  const errorClave = validarClave(clave)
  if (errorClave) throw new Error(errorClave)

  const { data, error } = await supabase.auth.signInWithPassword({
    email: correoParaUsuario(usuarioNormalizado),
    password: clave,
  })

  if (error) {
    throw new Error(mensajeDeError(error.message, 'acceso'))
  }

  const cuenta = cuentaDesdeSesion(data.session)
  if (!cuenta) {
    throw new Error('No se pudo iniciar sesión. Inténtalo de nuevo.')
  }

  return cuenta
}

export async function cerrarSesion(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) {
    throw new Error(`No se pudo cerrar la sesión: ${error.message}`)
  }
}

export async function obtenerSesion(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) {
    throw new Error(`No se pudo recuperar la sesión: ${error.message}`)
  }
  return data.session
}
