import { useState } from 'react'
import { api } from '../api'
import { useWorkspace } from '../components/WorkspaceContext'
import { Errors } from '../components/Feedback'
import useAction from '../components/useAction'

function RequirementEditor({ shift, skills, refresh }) {
  const [editing, setEditing] = useState(null)
  const { error, busy, run } = useAction()
  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const body = {
      turno: shift.id,
      habilidad: Number(values.habilidad),
      nivel_min: Number(values.nivel_min),
      cantidad: Number(values.cantidad),
    }
    run(async () => {
      await api(editing ? `/requisitos/${editing.id}/` : '/requisitos/', {
        method: editing ? 'PATCH' : 'POST',
        body,
      })
      setEditing(null)
      form.reset()
      await refresh()
    })
  }
  return (
    <>
      <Errors error={error} />
      <ul className="requirement-list">
        {shift.requisitos.map((r) => (
          <li key={r.id}>
            <span>
              <strong>
                {r.cantidad} × {r.habilidad_nombre}
              </strong>{' '}
              <small>nivel ≥ {r.nivel_min}</small>
            </span>
            <span>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => setEditing(r)}
              >
                Editar
              </button>
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('¿Eliminar este requisito?'))
                    run(async () => {
                      await api(`/requisitos/${r.id}/`, { method: 'DELETE' })
                      setEditing(null)
                      await refresh()
                    })
                }}
              >
                Quitar
              </button>
            </span>
          </li>
        ))}
      </ul>
      {!shift.requisitos.length && (
        <p className="hint">Este turno aún no tiene requisitos.</p>
      )}
      {skills.length > 0 ? (
        <form className="requirement-form" key={editing?.id ?? 'new'} onSubmit={submit}>
          <label>
            Habilidad
            <select name="habilidad" defaultValue={editing?.habilidad ?? ''} required>
              <option value="" disabled>
                Selecciona
              </option>
              {skills.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nivel mínimo
            <select name="nivel_min" defaultValue={editing?.nivel_min ?? 3}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input
              name="cantidad"
              type="number"
              min="1"
              step="1"
              defaultValue={editing?.cantidad ?? 1}
              required
            />
          </label>
          <button className="secondary" disabled={busy}>
            {busy ? 'Guardando…' : editing ? 'Guardar requisito' : 'Añadir requisito'}
          </button>
          {editing && (
            <button
              type="button"
              className="text-button"
              onClick={() => setEditing(null)}
            >
              Cancelar
            </button>
          )}
        </form>
      ) : (
        <p className="hint">
          Crea habilidades en la pantalla de empleados para añadir requisitos.
        </p>
      )}
    </>
  )
}

export default function Shifts() {
  const { data, refresh } = useWorkspace()
  const [editing, setEditing] = useState(null)
  const { error, busy, run } = useAction()
  const shifts = [...data.turnos].sort(
    (a, b) =>
      `${a.fecha}${a.hora_inicio}`.localeCompare(`${b.fecha}${b.hora_inicio}`) ||
      a.id - b.id,
  )
  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    run(async () => {
      await api(editing ? `/turnos/${editing.id}/` : '/turnos/', {
        method: editing ? 'PATCH' : 'POST',
        body,
      })
      setEditing(null)
      form.reset()
      await refresh()
    })
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">02 · La demanda</span>
          <h1>Turnos y requisitos</h1>
          <p className="muted">
            Indica cuándo, dónde y qué habilidades necesita cada turno.
          </p>
        </div>
        <span className="badge">{shifts.length} turnos</span>
      </div>
      <Errors error={error} />
      <section className="panel">
        <h2>{editing ? 'Editar turno' : 'Crear turno'}</h2>
        <form key={editing?.id ?? 'new'} className="inline-form" onSubmit={submit}>
          <label>
            Fecha
            <input
              name="fecha"
              type="date"
              defaultValue={editing?.fecha ?? ''}
              required
            />
          </label>
          <label>
            Inicio
            <input
              name="hora_inicio"
              type="time"
              step="60"
              defaultValue={editing?.hora_inicio.slice(0, 5) ?? '08:00'}
              required
            />
          </label>
          <label>
            Fin
            <input
              name="hora_fin"
              type="time"
              step="60"
              defaultValue={editing?.hora_fin.slice(0, 5) ?? '12:00'}
              required
            />
          </label>
          <label>
            Sede
            <input
              name="sede"
              maxLength="120"
              defaultValue={editing?.sede ?? ''}
              required
            />
          </label>
          <button disabled={busy}>
            {busy ? 'Guardando…' : editing ? 'Guardar turno' : 'Crear turno'}
          </button>
          {editing && (
            <button type="button" className="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          )}
        </form>
        <p className="hint">Los turnos empiezan y terminan en el mismo día.</p>
      </section>
      <div className="shift-grid">
        {shifts.map((t) => (
          <section className="panel shift-editor" key={t.id}>
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t.fecha}</span>
                <h2>
                  {t.hora_inicio.slice(0, 5)}–{t.hora_fin.slice(0, 5)} · {t.sede}
                </h2>
              </div>
              <div className="actions">
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => setEditing(t)}
                >
                  Editar
                </button>
                <button
                  className="text-button danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        '¿Eliminar el turno, sus requisitos y sus asignaciones?',
                      )
                    )
                      run(async () => {
                        await api(`/turnos/${t.id}/`, { method: 'DELETE' })
                        setEditing(null)
                        await refresh()
                      })
                  }}
                >
                  Eliminar
                </button>
              </div>
            </div>
            <RequirementEditor shift={t} skills={data.habilidades} refresh={refresh} />
          </section>
        ))}
      </div>
      {!shifts.length && (
        <section className="panel">
          <p className="muted">No hay turnos todavía. Crea uno y añade sus requisitos.</p>
        </section>
      )}
    </>
  )
}
