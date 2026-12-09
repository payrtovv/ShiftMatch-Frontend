import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { WorkspaceContext } from './WorkspaceContext'

const routes = [
  'empleados',
  'habilidades',
  'empleado-habilidades',
  'turnos',
  'requisitos',
  'asignaciones',
]
async function fetchWorkspace() {
  const values = await Promise.all(routes.map((route) => api(`/${route}/`)))
  return Object.fromEntries(routes.map((route, i) => [route, values[i]]))
}
export default function WorkspaceProvider({ children }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const refresh = useCallback(async () => {
    try {
      setData(await fetchWorkspace())
      setError(null)
    } catch (err) {
      setError(err)
      throw err
    }
  }, [])
  useEffect(() => {
    let cancelled = false
    fetchWorkspace()
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
    return () => {
      cancelled = true
    }
  }, [])
  return (
    <WorkspaceContext.Provider value={{ data, error, refresh }}>
      {children}
    </WorkspaceContext.Provider>
  )
}
