import { beforeEach, describe, expect, it, vi } from 'vitest'

const { authMock } = vi.hoisted(() => ({
  authMock: {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    getSession: vi.fn(),
  },
}))

vi.mock('../config/supabase', () => ({
  DB_SCHEMA: 'map_selector',
  supabase: { auth: authMock },
}))

import {
  cerrarSesion,
  correoParaUsuario,
  cuentaDesdeSesion,
  DOMINIO_CORREO_INTERNO,
  iniciarSesion,
  obtenerSesion,
  registrarCuenta,
  validarClave,
  validarUsuario,
} from './cuentasService'

const SESION = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'usuario-1',
    email: `maria.gomez@${DOMINIO_CORREO_INTERNO}`,
    user_metadata: { usuario: 'Maria.Gomez' },
  },
}

describe('services/cuentasService', () => {
  beforeEach(() => {
    authMock.signUp.mockReset()
    authMock.signInWithPassword.mockReset()
    authMock.signOut.mockReset()
    authMock.getSession.mockReset()
  })

  it('genera el correo interno en minúsculas desde el usuario', () => {
    expect(correoParaUsuario('  Maria.Gomez  ')).toBe(
      `maria.gomez@${DOMINIO_CORREO_INTERNO}`,
    )
  })

  it('valida usuario y contraseña antes de llamar a Supabase', async () => {
    expect(validarUsuario('ab')).toContain('3 y 30')
    expect(validarUsuario('maria.gomez')).toBeNull()
    expect(validarClave('12345')).toContain('6')
    expect(validarClave('123456')).toBeNull()

    await expect(registrarCuenta('ab', '123456')).rejects.toThrow(
      'Usa entre 3 y 30 caracteres',
    )
    await expect(iniciarSesion('maria.gomez', '12345')).rejects.toThrow(
      'al menos 6 caracteres',
    )
    expect(authMock.signUp).not.toHaveBeenCalled()
    expect(authMock.signInWithPassword).not.toHaveBeenCalled()
  })

  it('registra pasando el usuario como metadata y devuelve la sesión', async () => {
    authMock.signUp.mockResolvedValue({
      data: { user: SESION.user, session: SESION },
      error: null,
    })

    const resultado = await registrarCuenta('  Maria.Gomez  ', 'secreto123')

    expect(authMock.signUp).toHaveBeenCalledWith({
      email: `maria.gomez@${DOMINIO_CORREO_INTERNO}`,
      password: 'secreto123',
      options: { data: { usuario: 'Maria.Gomez' } },
    })
    expect(resultado).toEqual({
      cuenta: { id: 'usuario-1', usuario: 'Maria.Gomez' },
      requiereConfirmacion: false,
    })
  })

  it('detecta el registro duplicado cuando Supabase no crea identidades', async () => {
    authMock.signUp.mockResolvedValue({
      data: { user: { ...SESION.user, identities: [] }, session: null },
      error: null,
    })

    await expect(registrarCuenta('Maria.Gomez', 'secreto123')).rejects.toThrow(
      'Ese usuario ya está registrado. Inicia sesión.',
    )
  })

  it('traduce credenciales inválidas al iniciar sesión', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: { message: 'Invalid login credentials' },
    })

    await expect(iniciarSesion('Maria.Gomez', 'secreto123')).rejects.toThrow(
      'Usuario o contraseña incorrectos.',
    )
    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: `maria.gomez@${DOMINIO_CORREO_INTERNO}`,
      password: 'secreto123',
    })
  })

  it('recupera la sesión y la cuenta desde la metadata', async () => {
    authMock.getSession.mockResolvedValue({
      data: { session: SESION },
      error: null,
    })

    await expect(obtenerSesion()).resolves.toBe(SESION)
    expect(cuentaDesdeSesion(SESION as never)).toEqual({
      id: 'usuario-1',
      usuario: 'Maria.Gomez',
    })
    expect(cuentaDesdeSesion(null)).toBeNull()
  })

  it('informa un error legible si falla el cierre de sesión', async () => {
    authMock.signOut.mockResolvedValue({
      error: { message: 'network error' },
    })

    await expect(cerrarSesion()).rejects.toThrow(
      'No se pudo cerrar la sesión: network error',
    )
  })
})
