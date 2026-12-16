import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './context/AuthContext'
import useAuth from './context/useAuth'
import Login from './pages/Login'
import Signup from './pages/Signup'
import './App.css'

const Dashboard = lazy(() => import('./pages/Dashboard'))

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) return <div className="boot-screen"><span className="brand-mark">p</span><span>Opening your space...</span></div>
  return (
    <Suspense fallback={<div className="boot-screen"><span className="brand-mark">p</span><span>Opening your space...</span></div>}><Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/signup" element={user ? <Navigate to="/" replace /> : <Signup />} />
      <Route path="/*" element={user ? <Dashboard /> : <Navigate to="/login" replace />} />
    </Routes></Suspense>
  )
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /><Toaster position="top-right" theme="dark" richColors /></AuthProvider></BrowserRouter>
}
