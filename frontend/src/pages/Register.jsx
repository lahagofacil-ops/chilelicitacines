import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register, verify } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Register() {
  const navigate = useNavigate();

  const [step, setStep] = useState('register'); // 'register' | 'verify'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password) {
      setError('Email y contrasena son requeridos.');
      return;
    }
    if (password.length < 6) {
      setError('La contrasena debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await register(email, password, phone);
      setSuccess('Cuenta creada. Revisa tu correo y escribe el codigo de verificacion.');
      setStep('verify');
    } catch (err) {
      setError(err.message || 'Error al registrar. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!code || code.length < 6) {
      setError('Ingresa el codigo de 6 digitos.');
      return;
    }

    setLoading(true);
    try {
      await verify(email, code);
      navigate('/login', { state: { verified: true } });
    } catch (err) {
      setError(err.message || 'Codigo invalido. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <span className="logo-icon">CL</span>
          <h1>{step === 'register' ? 'Crear Cuenta' : 'Verificar Cuenta'}</h1>
          <p>
            {step === 'register'
              ? 'Registrate gratis para acceder a licitaciones.'
              : `Ingresa el codigo enviado a ${email}`}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {step === 'register' ? (
          <form onSubmit={handleRegister} className="auth-form">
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
                placeholder="Minimo 6 caracteres"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Telefono (opcional)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+56 9 1234 5678"
                disabled={loading}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="auth-form">
            <div className="form-group">
              <label htmlFor="code">Codigo de Verificacion</label>
              <input
                id="code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                required
                disabled={loading}
                className="code-input"
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Verificando...' : 'Verificar Cuenta'}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <p>
            Ya tienes cuenta?{' '}
            <Link to="/login">Inicia Sesion</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
