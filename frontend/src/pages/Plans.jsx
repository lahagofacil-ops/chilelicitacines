import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isLoggedIn } from '../services/auth';
import { createPayment } from '../services/api';
import PlanCard from '../components/PlanCard';

export default function Plans() {
  const navigate = useNavigate();
  const logged = isLoggedIn();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [alreadyActive, setAlreadyActive] = useState(false);

  const handleFreePlan = () => {
    navigate('/register');
  };

  const handleProPlan = async () => {
    setError('');
    setAlreadyActive(false);

    if (!logged) {
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      const data = await createPayment();

      if (data.status === 'already_active') {
        setAlreadyActive(true);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        setError('No se pudo iniciar el pago. Intenta nuevamente.');
      }
    } catch (err) {
      setError(err.message || 'Error al procesar el pago.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="plans-page">
      <div className="plans-container">
        <h1 className="section-title">Planes y Precios</h1>
        <p className="section-subtitle">Elige el plan que mejor se adapte a tus necesidades</p>

        {error && <div className="alert alert-error">{error}</div>}
        {alreadyActive && (
          <div className="alert alert-success">
            Ya tienes acceso activo. Puedes buscar licitaciones desde tu Dashboard.
          </div>
        )}

        <div className="plans-grid">
          <PlanCard
            name="Free"
            price="$0"
            features={[
              '4 busquedas diarias',
              'Busqueda por fecha',
              'Busqueda por codigo',
              'Resultados basicos'
            ]}
            cta="Registrarse"
            highlighted={false}
            onCta={handleFreePlan}
          />
          <PlanCard
            name="Pro"
            price="$10.990"
            period="CLP / pago unico"
            features={[
              'Busquedas ilimitadas',
              'Busqueda por fecha',
              'Busqueda por codigo',
              'Acceso completo',
              'Soporte prioritario'
            ]}
            cta={loading ? 'Procesando...' : 'Suscribirme'}
            highlighted={true}
            onCta={handleProPlan}
            disabled={loading}
          />
        </div>
      </div>
    </div>
  );
}
