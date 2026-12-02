import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { authMock, authState } = vi.hoisted(() => {
  const state: {
    callback: ((evento: string, sesion: unknown) => void) | null
  } = { callback: null }

  return {
    authState: state,
    authMock: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(
        (callback: (evento: string, sesion: unknown) => void) => {
          state.callback = callback
          return {
            data: {
              subscription: {
                unsubscribe: vi.fn(),
              },
            },
          }
        },
      ),
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  }
})

vi.mock('../config/supabase', () => ({
  DB_SCHEMA: 'map_selector',
  supabase: { auth: authMock },
}))

import { useSesion } from './useSesion'

const SESION = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'usuario-1',
    email: 'maria.gomez@example.com',
    user_metadata: { usuario: 'Maria.Gomez' },
  },
}

const OTRA_SESION = {
  ...SESION,
  access_token: 'token-2',
  user: {
    ...SESION.user,
    id: 'usuario-2',
    user_metadata: { usuario: 'Pedro' },
  },
}

describe('hooks/useSesion', () => {
  beforeEach(() => {
    authState.callback = null
    authMock.getSession.mockResolvedValue({
      data: { session: SESION },
      error: null,
    })
    authMock.signInWithPassword.mockReset()
    authMock.signOut.mockReset()
  })

  it('restaura la sesión al iniciar y expone la cuenta', async () => {
    const { result } = renderHook(() => useSesion())

    await waitFor(() => expect(result.current.cargando).toBe(false))

    expect(result.current.cuenta).toEqual({
      id: 'usuario-1',
      usuario: 'Maria.Gomez',
    })
    expect(result.current.error).toBeNull()
  })

  it('inicia sesión, reacciona al cierre emitido por Supabase y cierra localmente', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: { session: OTRA_SESION },
      error: null,
    })
    authMock.signOut.mockResolvedValue({ error: null })

    const { result } = renderHook(() => useSesion())
    await waitFor(() => expect(result.current.cargando).toBe(false))

    await act(async () => {
      await result.current.iniciarSesion('Pedro', 'secreto123')
    })

    expect(result.current.cuenta).toEqual({
      id: 'usuario-2',
      usuario: 'Pedro',
    })

    act(() => {
      authState.callback?.('SIGNED_OUT', null)
    })
    expect(result.current.cuenta).toBeNull()

    await act(async () => {
      await result.current.iniciarSesion('Pedro', 'secreto123')
      await result.current.cerrarSesion()
    })

    expect(result.current.cuenta).toBeNull()
    expect(authMock.signOut).toHaveBeenCalledTimes(1)
  })
})
