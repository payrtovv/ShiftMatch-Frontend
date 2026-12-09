import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useWorkspace } from "../components/WorkspaceContext";
import { Errors, Progress } from "../components/Feedback";
import useAction from "../components/useAction";

const reasons = {
  sin_nivel_suficiente: "Nivel insuficiente",
  traslape_horario: "Traslape de horarios",
  tope_horas: "Tope de horas semanales",
  ya_asignado_en_turno: "Ya asignado en el turno",
  sin_empleados_con_habilidad: "Nadie tiene la habilidad",
  pendiente_asignacion: "Pendiente de generar asignación",
};

export default function Dashboard() {
  const { data, refresh } = useWorkspace();
  const [range, setRange] = useState({ fecha_desde: "", fecha_hasta: "" });
  const [applied, setApplied] = useState({});
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(true);
  const [notice, setNotice] = useState("");
  const [skillsReport, setSkillsReport] = useState(null);
  const { error, busy, run } = useAction();
  const { error: skillsError, busy: skillsBusy, run: runSkills } = useAction();
  useEffect(() => {
    const controller = new AbortController();
    api(`/reporte/?${new URLSearchParams(applied)}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setReport(result);
          setReportError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setReportError(err);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [data, applied]);

  const shiftsById = new Map(data.turnos.map((t) => [t.id, t]));
  const employeesById = new Map(data.empleados.map((e) => [e.id, e]));
  const skillsById = new Map(data.habilidades.map((h) => [h.id, h]));
  const cleanRange = () =>
    Object.fromEntries(Object.entries(range).filter(([, value]) => value));
  const covered =
    report?.cobertura_por_turno.filter((c) => c.porcentaje === 100).length ?? 0;
  const missing =
    report?.brechas.reduce((sum, gap) => sum + gap.faltantes, 0) ?? 0;
  const invalidRange = Boolean(
    range.fecha_desde &&
    range.fecha_hasta &&
    range.fecha_desde > range.fecha_hasta,
  );

  function showSkillsReport() {
    const selected = cleanRange();
    setSkillsReport(null);

    runSkills(async () => {
      const requirements = await api(
        `/reporte-habilidades/?${new URLSearchParams(selected)}`,
      );
      setSkillsReport({ requirements, range: selected });
    });
  }

  function generate() {
    const selected = cleanRange();
    run(async () => {
      const result = await api("/generar/", {
        method: "POST",
        body: { ...selected, reiniciar: restarting },
      });
      setReport(result);
      setApplied(selected);
      setNotice("Asignación generada y guardada.");
      await refresh();
    });
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">03 · Vista general</span>
          <h1>Tablero de asignación</h1>
          <p className="muted">
            Una vista clara de tu cobertura y de las brechas que necesitan
            atención.
          </p>
        </div>
        <Link className="button secondary" to="/turnos">
          Gestionar turnos
        </Link>
      </div>
      <section className="panel">
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setApplied(cleanRange());
            setNotice("");
          }}
        >
          <label>
            Desde
            <input
              type="date"
              value={range.fecha_desde}
              onChange={(e) =>
                setRange({ ...range, fecha_desde: e.target.value })
              }
            />
          </label>
          <label>
            Hasta
            <input
              type="date"
              min={range.fecha_desde || undefined}
              value={range.fecha_hasta}
              onChange={(e) =>
                setRange({ ...range, fecha_hasta: e.target.value })
              }
            />
          </label>
          <button className="secondary" disabled={busy}>
            Ver reporte
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy || skillsBusy || invalidRange}
            onClick={showSkillsReport}
          >
            {skillsBusy ? "Consultando…" : "Ver resumen de habilidades"}
          </button>
          <button
            type="button"
            disabled={
              busy ||
              !data.turnos.length ||
              (range.fecha_desde &&
                range.fecha_hasta &&
                range.fecha_desde > range.fecha_hasta)
            }
            onClick={generate}
          >
            {busy ? "Generando…" : "Generar asignación"}
          </button>
        </form>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={restarting}
            onChange={(e) => setRestarting(e.target.checked)}
          />
          Reemplazar las asignaciones del rango al generar
        </label>
        <p className="hint">
          Sin fechas se incluyen todos los turnos. La carga muestra la semana
          completa, incluso si el rango cubre solo algunos días.
        </p>
      </section>
      <Errors error={skillsError} />
      {skillsReport && (
        <section className="panel" aria-label="Resumen de habilidades">
          <div className="section-heading">
            <h2>Resumen de habilidades</h2>
          </div>
          {skillsReport.requirements.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Habilidad</th>
                    <th>Veces que se repite</th>
                    <th>Total de plazas solicitadas</th>
                  </tr>
                </thead>
                <tbody>
                  {skillsReport.requirements.map((skill) => (
                    <tr key={skill.habilidad}>
                      <th scope="row">{skill.habilidad_nombre}</th>
                      <td>{skill.repeticiones}</td>
                      <td>{skill.cantidad_total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">
              No hay requisitos para el rango seleccionado.
            </p>
          )}
        </section>
      )}
      <Errors error={error || reportError} />
      {notice && (
        <div className="alert success" role="status">
          {notice}
        </div>
      )}
      {loading && <p role="status">Cargando reporte…</p>}
      {report && (
        <>
          <div className="stats">
            <section className="panel stat">
              <span>Cobertura global</span>
              <strong>{report.cobertura_global}%</strong>
              <progress
                max="100"
                value={report.cobertura_global}
                aria-label="Cobertura global"
              />
            </section>
            <section className="panel stat">
              <span>Turnos completos</span>
              <strong>
                {covered}
                <small> / {report.cobertura_por_turno.length}</small>
              </strong>
            </section>
            <section className="panel stat">
              <span>Plazas por cubrir</span>
              <strong>{missing}</strong>
            </section>
          </div>
          <div className="dashboard-grid">
            <section>
              <div className="section-heading">
                <h2>Cobertura por turno</h2>
                <div className="legend">
                  <span className="dot green" />
                  Completo <span className="dot yellow" />
                  Parcial <span className="dot red" />
                  Sin cubrir
                </div>
              </div>
              <div className="coverage-grid">
                {report.cobertura_por_turno.map((c) => {
                  const t = shiftsById.get(c.turno_id);
                  if (!t) return null;
                  const assigned = report.asignaciones.filter(
                    (a) => a.turno_id === t.id,
                  );
                  const color =
                    c.porcentaje === 100
                      ? "green"
                      : c.porcentaje === 0
                        ? "red"
                        : "yellow";
                  return (
                    <article className={`coverage-card ${color}`} key={t.id}>
                      <div className="section-heading">
                        <span className="eyebrow">{t.fecha}</span>
                        <span className={`badge ${color}`}>
                          {c.porcentaje === 100
                            ? "Completo"
                            : c.porcentaje === 0
                              ? "Sin cubrir"
                              : "Parcial"}{" "}
                          · {c.porcentaje}%
                        </span>
                      </div>
                      <h3>
                        {t.hora_inicio.slice(0, 5)}–{t.hora_fin.slice(0, 5)}
                      </h3>
                      <p className="muted">
                        {t.sede} · {c.cubiertos} de {c.requeridos} plazas
                      </p>
                      {t.requisitos.map((r) => (
                        <p key={r.id} className="hint">
                          {r.cantidad} × {r.habilidad_nombre} · nivel ≥{" "}
                          {r.nivel_min}
                        </p>
                      ))}
                      <ul className="assignment-list">
                        {assigned.map((a) => (
                          <li key={a.empleado_id}>
                            <strong>
                              {employeesById.get(a.empleado_id)?.nombre}
                            </strong>
                            <span>
                              {skillsById.get(a.habilidad_id)?.nombre}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {!assigned.length && (
                        <p className="hint">
                          {c.requeridos
                            ? "Sin empleados asignados."
                            : "Sin requisitos definidos."}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
              {!report.cobertura_por_turno.length && (
                <div className="panel">
                  <p className="muted">No hay turnos en este rango.</p>
                </div>
              )}
            </section>
            <aside className="panel gap-panel">
              <h2>Brechas de cobertura</h2>
              <p className="muted">Qué falta y por qué.</p>
              {!report.brechas.length && (
                <p className="success-text">No hay brechas en este rango.</p>
              )}
              {report.brechas.map((g) => {
                const t = shiftsById.get(g.turno_id);
                return (
                  <article className="gap" key={g.requisito_id}>
                    <span className="eyebrow">
                      {t?.fecha} · {t?.hora_inicio.slice(0, 5)} · {t?.sede}
                    </span>
                    <h3>
                      {g.faltantes} × {g.habilidad}
                    </h3>
                    <p className="gap-reason">
                      {reasons[g.causa_principal] ?? g.causa_principal}
                    </p>
                    <details>
                      <summary>Detalle de descartes</summary>
                      <ul>
                        {Object.entries(g.detalle_causas).map(
                          ([cause, count]) => (
                            <li key={cause}>
                              {reasons[cause] ?? cause}:{" "}
                              <strong>{count}</strong>
                            </li>
                          ),
                        )}
                      </ul>
                      {!Object.keys(g.detalle_causas).length && (
                        <p>
                          Hay candidatos disponibles. Genera la asignación para
                          cubrir estas plazas.
                        </p>
                      )}
                    </details>
                  </article>
                );
              })}
            </aside>
          </div>
          <section className="panel">
            <h2>Carga semanal por empleado</h2>
            <div className="load-grid">
              {report.carga_por_empleado.map((load) => (
                <div
                  key={`${load.empleado_id}-${load.anio_iso}-${load.semana_iso}`}
                >
                  <Progress
                    label={`${employeesById.get(load.empleado_id)?.nombre} · semana ${load.semana_iso}, ${load.anio_iso}`}
                    value={load.porcentaje}
                  />
                  <p className="hint">
                    {load.horas_asignadas} / {load.max_horas_semana} h
                  </p>
                </div>
              ))}
            </div>
            {!report.carga_por_empleado.length && (
              <p className="muted">
                Añade empleados y turnos para ver la carga semanal.
              </p>
            )}
          </section>
        </>
      )}
    </>
  );
}
