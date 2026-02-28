import { Link } from 'react-router-dom';
import { isLoggedIn } from '../services/auth';

export default function Landing() {
  const logged = isLoggedIn();

  return (
    <div className="landing">
      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Encuentra las mejores<br />
            <span className="text-primary">licitaciones de Chile</span>
          </h1>
          <p className="hero-subtitle">
            Busca y analiza licitaciones del Mercado Publico de forma rapida,
            profesional e inteligente. Ahorra horas de trabajo cada dia.
          </p>
          <div className="hero-actions">
            {logged ? (
              <Link to="/dashboard" className="btn btn-primary btn-lg">
                Ir al Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Registrarse Gratis
                </Link>
                <Link to="/login" className="btn btn-outline btn-lg">
                  Iniciar Sesion
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="section">
        <h2 className="section-title">Como Funciona</h2>
        <p className="section-subtitle">En 3 simples pasos</p>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <h3>Registrate</h3>
            <p>Crea tu cuenta gratis en segundos. Solo necesitas un correo electronico.</p>
          </div>
          <div className="step-card">
            <div className="step-number">2</div>
            <h3>Busca</h3>
            <p>Busca licitaciones por fecha o codigo. Resultados directos del Mercado Publico.</p>
          </div>
          <div className="step-card">
            <div className="step-number">3</div>
            <h3>Encuentra</h3>
            <p>Accede a los detalles completos y postula a las oportunidades que te interesan.</p>
          </div>
        </div>
      </section>

      {/* BENEFICIOS */}
      <section className="section section-alt">
        <h2 className="section-title">Por que ChileLicitaciones</h2>
        <p className="section-subtitle">Herramientas pensadas para profesionales</p>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">&#9889;</div>
            <h3>Busqueda Rapida</h3>
            <p>Resultados en segundos directamente desde la API de Mercado Publico.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">&#128270;</div>
            <h3>Filtros Precisos</h3>
            <p>Busca por fecha o codigo de licitacion. Encuentra exactamente lo que necesitas.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">&#128274;</div>
            <h3>Acceso Seguro</h3>
            <p>Tu cuenta protegida con verificacion por email y conexion cifrada.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">&#128241;</div>
            <h3>Responsive</h3>
            <p>Usa la plataforma desde tu computador, tablet o celular sin problemas.</p>
          </div>
        </div>
      </section>

      {/* PLANES */}
      <section className="section">
        <h2 className="section-title">Planes</h2>
        <p className="section-subtitle">Elige el plan que se ajuste a ti</p>
        <div className="plans-grid">
          <div className="plan-card">
            <h3 className="plan-name">Free</h3>
            <div className="plan-price">
              <span className="plan-amount">$0</span>
            </div>
            <ul className="plan-features">
              <li><span className="check-icon">&#10003;</span> 4 busquedas diarias</li>
              <li><span className="check-icon">&#10003;</span> Busqueda por fecha</li>
              <li><span className="check-icon">&#10003;</span> Busqueda por codigo</li>
              <li><span className="check-icon">&#10003;</span> Resultados basicos</li>
            </ul>
            <Link to="/register" className="btn btn-outline btn-block">
              Registrarse
            </Link>
          </div>
          <div className="plan-card plan-highlighted">
            <span className="plan-badge">Recomendado</span>
            <h3 className="plan-name">Pro</h3>
            <div className="plan-price">
              <span className="plan-amount">$10.990</span>
              <span className="plan-period">CLP / unico</span>
            </div>
            <ul className="plan-features">
              <li><span className="check-icon">&#10003;</span> Busquedas ilimitadas</li>
              <li><span className="check-icon">&#10003;</span> Busqueda por fecha</li>
              <li><span className="check-icon">&#10003;</span> Busqueda por codigo</li>
              <li><span className="check-icon">&#10003;</span> Acceso completo</li>
              <li><span className="check-icon">&#10003;</span> Soporte prioritario</li>
            </ul>
            <Link to="/planes" className="btn btn-primary btn-block">
              Suscribirme
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
