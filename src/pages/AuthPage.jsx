import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Errors } from '../components/Feedback'

export default function AuthPage({ register = false }) {
  const auth = useAuth()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  if (auth.user) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setError(null)
    setBusy(true)
    try {
      await (register ? auth.register(data) : auth.login(data))
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <span className="wordmark">
          S<span>↗</span> ShiftMatch
        </span>
        <h1>
          Las personas adecuadas.
          <br />
          En cada turno.
        </h1>
        <p>Organiza habilidades, asigna turnos y entiende qué falta por cubrir.</p>
        <span className="eyebrow">Planificación clara · Decisiones trazables</span>
      </section>
      <section className="auth-card">
        <h2>{register ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h2>
        <p className="muted">
          {register
            ? 'Tu espacio empieza vacío y solo tú puedes acceder a sus datos.'
            : 'Entra a tu espacio de planificación.'}
        </p>
        {auth.notice && (
          <div className="alert" role="status">
            {auth.notice}
          </div>
        )}
        <Errors error={error} />
        <form onSubmit={submit} className="stack">
          <label>
            Usuario
            <input name="username" autoComplete="username" maxLength="150" required />
          </label>
          {register && (
            <label>
              Email <span className="muted">(opcional)</span>
              <input name="email" type="email" autoComplete="email" />
            </label>
          )}
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
            />
          </label>
          {register && (
            <>
              <p className="hint">
                Usa al menos 8 caracteres. Evita contraseñas comunes, solo numéricas o
                similares a tu usuario.
              </p>
              <label>
                Confirmar contraseña
                <input
                  name="password2"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          )}
          <button disabled={busy}>
            {busy ? 'Procesando…' : register ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>
        <p>
          {register ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Inicia sesión' : 'Regístrate'}
          </Link>
        </p>
      </section>
    </main>
  )
}
