import { Routes, Route, Navigate } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import { useAuth } from './auth/AuthContext'
import WorkspaceProvider from './components/WorkspaceProvider'
import Layout from './components/Layout'
import AuthPage from './pages/AuthPage'
import Employees from './pages/Employees'
import Shifts from './pages/Shifts'
import Dashboard from './pages/Dashboard'

function Workspace() {
  const { user } = useAuth()
  return (
    <WorkspaceProvider key={user.id}>
      <Layout />
    </WorkspaceProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthPage key="login" />} />
        <Route path="/register" element={<AuthPage register key="register" />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Workspace />}>
            <Route index element={<Dashboard />} />
            <Route path="empleados" element={<Employees />} />
            <Route path="turnos" element={<Shifts />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
