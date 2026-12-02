import { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const close = () => setOpen(false)

  const handleLogout = () => {
    logout()
    close()
    navigate('/')
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <img src="/favicon.svg" alt="" width="28" height="28" />
          StudyPlanner
        </Link>

        <button className="menu-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span />
          <span />
          <span />
        </button>

        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end onClick={close}>Home</NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
              <NavLink to="/courses" onClick={close}>Courses</NavLink>
              <NavLink to="/tasks" onClick={close}>Tasks</NavLink>
            </>
          )}
          <NavLink to="/api-explorer" onClick={close}>API</NavLink>
          {user ? (
            <div className="nav-user">
              <span className="hide-sm">Hi, {user.name.split(' ')[0]}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Log out</button>
            </div>
          ) : (
            <NavLink to="/login" className="btn btn-primary btn-sm" onClick={close}>Log in</NavLink>
          )}
        </nav>
      </div>
    </header>
  )
}
