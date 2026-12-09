import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useWorkspace } from './WorkspaceContext'
import { Errors } from './Feedback'
import { api } from '../api'

export default function Layout() {
  const { user, logout } = useAuth()
  const { data, error, refresh } = useWorkspace()
  const [busy, setBusy] = useState(false)
  const [demoError, setDemoError] = useState(null)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const empty =
    data && !data.empleados.length && !data.habilidades.length && !data.turnos.length
  async function loadDemo() {
    setBusy(true)
    setDemoError(null)
    try {
      await api('/demo/cargar/', { method: 'POST' })
      await refresh()
    } catch (err) {
      setDemoError(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <header className="topbar">
        <NavLink className="wordmark" to="/">
          S<span>↗</span> ShiftMatch
        </NavLink>
        <nav aria-label="Navegación principal">
          <NavLink to="/" end>
            Tablero
          </NavLink>
          <NavLink to="/empleados">Empleados y habilidades</NavLink>
          <NavLink to="/turnos">Turnos y requisitos</NavLink>
        </nav>
        <div className="session">
          <span>{user.username}</span>
          <button
            className="secondary small"
            disabled={logoutBusy}
            onClick={async () => {
              setLogoutBusy(true)
              try {
                await logout()
              } catch {
                /* Local session is cleared even when offline. */
              }
            }}
          >
            {logoutBusy ? 'Cerrando…' : 'Cerrar sesión'}
          </button>
        </div>
      </header>
      <main className="workspace">
        <Errors error={error} />
        {error && (
          <button className="secondary" onClick={() => refresh().catch(() => {})}>
            Reintentar carga
          </button>
        )}
        {!data ? (
          <p role="status">Cargando tu espacio…</p>
        ) : (
          <>
            {empty && (
              <section className="empty">
                <div>
                  <span className="eyebrow">Tu primera planificación</span>
                  <h2>Todo empieza con tu equipo</h2>
                  <p>
                    1. Crea habilidades y empleados. 2. Define sus niveles. 3. Añade
                    turnos y requisitos. 4. Genera la asignación.
                  </p>
                  <p className="muted">
                    También puedes probar una semana de ejemplo: 7–13 de diciembre de
                    2026.
                  </p>
                </div>
                <button disabled={busy} onClick={loadDemo}>
                  {busy ? 'Cargando…' : 'Cargar datos de ejemplo'}
                </button>
                <Errors error={demoError} />
              </section>
            )}
            <Outlet />
          </>
        )}
      </main>
      <footer>ShiftMatch · Planificación por habilidades</footer>
    </>
  )
}
