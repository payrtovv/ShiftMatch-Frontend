import { useState } from 'react'
import { api } from '../api'
import { useWorkspace } from '../components/WorkspaceContext'
import { Errors } from '../components/Feedback'
import useAction from '../components/useAction'

export default function Employees() {
  const { data, refresh } = useWorkspace()
  const [employee, setEmployee] = useState(null)
  const [skill, setSkill] = useState(null)
  const { error, busy, run } = useAction()
  const levels = new Map(
    data['empleado-habilidades'].map((item) => [
      `${item.empleado}-${item.habilidad}`,
      item,
    ]),
  )

  function submitEmployee(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    body.max_horas_semana = Number(body.max_horas_semana)
    run(async () => {
      await api(employee ? `/empleados/${employee.id}/` : '/empleados/', {
        method: employee ? 'PATCH' : 'POST',
        body,
      })
      setEmployee(null)
      form.reset()
      await refresh()
    })
  }
  function submitSkill(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    run(async () => {
      await api(skill ? `/habilidades/${skill.id}/` : '/habilidades/', {
        method: skill ? 'PATCH' : 'POST',
        body,
      })
      setSkill(null)
      form.reset()
      await refresh()
    })
  }
  function remove(route, item) {
    if (
      !window.confirm(
        `¿Eliminar ${item.nombre}? Se eliminarán también sus relaciones y asignaciones.`,
      )
    )
      return
    run(async () => {
      await api(`/${route}/${item.id}/`, { method: 'DELETE' })
      setEmployee(null)
      setSkill(null)
      await refresh()
    })
  }
  function updateLevel(e, h, value) {
    const existing = levels.get(`${e.id}-${h.id}`)
    run(async () => {
      if (!value && existing)
        await api(`/empleado-habilidades/${existing.id}/`, { method: 'DELETE' })
      else if (value)
        await api(
          existing ? `/empleado-habilidades/${existing.id}/` : '/empleado-habilidades/',
          {
            method: existing ? 'PATCH' : 'POST',
            body: { empleado: e.id, habilidad: h.id, nivel: Number(value) },
          },
        )
      await refresh()
    })
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">01 · Tu equipo</span>
          <h1>Empleados y habilidades</h1>
          <p className="muted">
            Define qué sabe hacer cada persona y cuántas horas puede trabajar por semana.
          </p>
        </div>
        <span className="badge">
          {data.empleados.length} empleados · {data.habilidades.length} habilidades
        </span>
      </div>
      <Errors error={error} />
      <div className="two-columns">
        <section className="panel">
          <h2>{employee ? 'Editar empleado' : 'Añadir empleado'}</h2>
          <form
            key={employee?.id ?? 'new-employee'}
            className="inline-form"
            onSubmit={submitEmployee}
          >
            <label>
              Nombre
              <input
                name="nombre"
                defaultValue={employee?.nombre ?? ''}
                maxLength="120"
                required
              />
            </label>
            <label>
              Máximo de horas / semana
              <input
                name="max_horas_semana"
                type="number"
                min="1"
                step="1"
                defaultValue={employee?.max_horas_semana ?? 40}
                required
              />
            </label>
            <button disabled={busy}>{employee ? 'Guardar' : 'Añadir'}</button>
            {employee && (
              <button
                className="secondary"
                type="button"
                onClick={() => setEmployee(null)}
              >
                Cancelar
              </button>
            )}
          </form>
        </section>
        <section className="panel">
          <h2>{skill ? 'Editar habilidad' : 'Añadir habilidad'}</h2>
          <form
            key={skill?.id ?? 'new-skill'}
            className="inline-form"
            onSubmit={submitSkill}
          >
            <label>
              Nombre
              <input
                name="nombre"
                maxLength="100"
                defaultValue={skill?.nombre ?? ''}
                required
              />
            </label>
            <button disabled={busy}>{skill ? 'Guardar' : 'Añadir'}</button>
            {skill && (
              <button type="button" className="secondary" onClick={() => setSkill(null)}>
                Cancelar
              </button>
            )}
          </form>
          <div className="skill-list">
            {data.habilidades.map((h) => (
              <div className="skill-chip" key={h.id}>
                <span>{h.nombre}</span>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => setSkill(h)}
                  aria-label={`Editar habilidad ${h.nombre}`}
                >
                  Editar
                </button>
                <button
                  className="text-button danger"
                  disabled={busy}
                  onClick={() => remove('habilidades', h)}
                  aria-label={`Eliminar habilidad ${h.nombre}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Matriz de habilidades</h2>
          <span className="muted">— Sin habilidad · 1 Básico → 5 Experto</span>
        </div>
        {!data.empleados.length ? (
          <p className="muted">Añade tu primer empleado para empezar.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Horas / semana</th>
                  {data.habilidades.map((h) => (
                    <th key={h.id}>{h.nombre}</th>
                  ))}
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.empleados.map((e) => (
                  <tr key={e.id}>
                    <th scope="row">{e.nombre}</th>
                    <td>{e.max_horas_semana} h</td>
                    {data.habilidades.map((h) => (
                      <td key={h.id}>
                        <select
                          aria-label={`Nivel de ${e.nombre} en ${h.nombre}`}
                          disabled={busy}
                          value={levels.get(`${e.id}-${h.id}`)?.nivel ?? ''}
                          onChange={(event) => updateLevel(e, h, event.target.value)}
                        >
                          <option value="">—</option>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </td>
                    ))}
                    <td className="actions">
                      <button
                        className="text-button"
                        disabled={busy}
                        onClick={() => setEmployee(e)}
                      >
                        Editar
                      </button>
                      <button
                        className="text-button danger"
                        disabled={busy}
                        onClick={() => remove('empleados', e)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!data.habilidades.length && (
          <p className="hint">Crea una habilidad para añadir columnas a la matriz.</p>
        )}
        {busy && (
          <p className="hint" role="status">
            Guardando cambios…
          </p>
        )}
      </section>
    </>
  )
}
