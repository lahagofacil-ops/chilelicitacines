import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isLoggedIn, getUser, logout } from '../services/auth';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const logged = isLoggedIn();
  const user = getUser();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          <span className="logo-icon">CL</span>
          <span className="logo-text">ChileLicitaciones</span>
        </Link>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          <span className={`hamburger ${menuOpen ? 'open' : ''}`}></span>
        </button>

        <nav className={`nav ${menuOpen ? 'nav-open' : ''}`}>
          <Link to="/" onClick={() => setMenuOpen(false)}>Inicio</Link>
          <Link to="/planes" onClick={() => setMenuOpen(false)}>Planes</Link>

          {logged ? (
            <>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <span className="nav-user">{user?.email}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                Cerrar Sesion
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>Iniciar Sesion</Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                Registrarse
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
