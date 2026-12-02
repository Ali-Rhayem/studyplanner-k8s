import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'
import Tasks from './pages/Tasks'
import ApiExplorer from './pages/ApiExplorer'
import NotFound from './pages/NotFound'
import './App.css'

// set at build time: docker build --build-arg APP_VERSION=v2.0 ...
const APP_VERSION = import.meta.env.VITE_APP_VERSION || 'dev'

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Navigate to="/login?mode=register" replace />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/tasks" element={<Tasks />} />
          </Route>
          <Route path="/api-explorer" element={<ApiExplorer />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        StudyPlanner {APP_VERSION} &middot; AIDE 501 DevOps &middot; React + Express + MySQL on Kubernetes
      </footer>
    </div>
  )
}

export default App
