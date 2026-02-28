import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { login as loginAPI } from '../services/api';
import { setToken, setUser } from '../services/auth';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const verified = location.state?.verified;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Email y contrasena son requeridos.');
      return;
    }

    setLoading(true);
    try {
      const data = await loginAPI(email, password);
      setToken(data.token);
      setUser(data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Credenciales invalidas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="logo-icon">CL</span>
          <h1>Iniciar Sesion</h1>
          <p>Accede a tu cuenta de ChileLicitaciones</p>
        </div>

        {verified && (
          <div className="alert alert-success">
            Cuenta verificada exitosamente. Ahora inicia sesion.
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Correo Electronico</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.cl"
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Contrasena</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contrasena"
              required
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Ingresando...' : 'Iniciar Sesion'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            No tienes cuenta?{' '}
            <Link to="/register">Registrate</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
