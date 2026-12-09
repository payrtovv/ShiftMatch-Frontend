import { useCallback, useEffect, useState } from 'react'
import { api, TOKEN_KEY } from '../api'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(true)
  const [bootError, setBootError] = useState(false)
  const [notice, setNotice] = useState('')
  const [retry, setRetry] = useState(0)

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    const expired = () => {
      clear()
      setNotice('Tu sesión dejó de ser válida. Inicia sesión de nuevo.')
    }
    const storage = (event) => {
      if (event.key === TOKEN_KEY) window.location.reload()
    }
    window.addEventListener('shiftmatch:expired', expired)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener('shiftmatch:expired', expired)
      window.removeEventListener('storage', storage)
    }
  }, [clear])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    async function boot() {
      if (localStorage.getItem(TOKEN_KEY)) {
        try {
          const current = await api('/auth/me/', { signal: controller.signal })
          if (!cancelled) setUser(current)
        } catch (error) {
          if (!cancelled && error.status !== 401) setBootError(true)
        }
      }
      if (!cancelled) setLoading(false)
    }
    boot()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [retry])

  async function authenticate(path, data) {
    const session = await api(`/auth/${path}/`, {
      method: 'POST',
      body: data,
      publicRequest: true,
    })
    localStorage.setItem(TOKEN_KEY, session.token)
    setToken(session.token)
    setUser(session.user)
    setNotice('')
  }

  async function logout() {
    try {
      await api('/auth/logout/', { method: 'POST' })
    } finally {
      clear()
    }
  }

  if (loading)
    return (
      <div className="boot" role="status">
        Validando sesión…
      </div>
    )
  if (bootError)
    return (
      <div className="boot">
        <h1>No se pudo validar la sesión</h1>
        <p>Comprueba la conexión con el backend.</p>
        <button
          onClick={() => {
            setBootError(false)
            setLoading(true)
            setRetry((n) => n + 1)
          }}
        >
          Reintentar
        </button>
      </div>
    )
  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        notice,
        login: (data) => authenticate('login', data),
        register: (data) => authenticate('register', data),
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
