import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="logo-icon">CL</span>
          <span className="logo-text">ChileLicitaciones</span>
          <p className="footer-desc">
            Inteligencia para Mercado Publico de Chile.
          </p>
        </div>

        <div className="footer-links">
          <h4>Navegacion</h4>
          <Link to="/">Inicio</Link>
          <Link to="/planes">Planes</Link>
          <Link to="/register">Registrarse</Link>
          <Link to="/login">Iniciar Sesion</Link>
        </div>

        <div className="footer-links">
          <h4>Contacto</h4>
          <a href="mailto:soporte@chilelicitaciones.cl">soporte@chilelicitaciones.cl</a>
          <p>Santiago, Chile</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} ChileLicitaciones. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
