import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { me, searchTenders, getFilters } from '../services/api';
import TenderCard from '../components/TenderCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const paymentSuccess = searchParams.get('payment') === 'success';

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Filter options from backend
  const [filterOptions, setFilterOptions] = useState({
    regiones: [],
    comunas: [],
    tipos: [],
    estados: []
  });
  const [loadingFilters, setLoadingFilters] = useState(false);

  // Search params (all server-side)
  const [q, setQ] = useState('');
  const [date, setDate] = useState('');
  const [code, setCode] = useState('');
  const [estado, setEstado] = useState('');
  const [region, setRegion] = useState('');
  const [comuna, setComuna] = useState('');
  const [tipo, setTipo] = useState('');

  // Results + pagination
  const [tenders, setTenders] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searched, setSearched] = useState(false);
  const [paymentMsg, setPaymentMsg] = useState(paymentSuccess);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [limit] = useState(50);

  // Load user + filters on mount
  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await me();
        setUser(data);
      } catch (err) {
        console.error('Error cargando usuario:', err.message);
      } finally {
        setLoadingUser(false);
      }
    };
    loadUser();
  }, []);

  useEffect(() => {
    const loadFilters = async () => {
      setLoadingFilters(true);
      try {
        const data = await getFilters();
        setFilterOptions({
          regiones: data.regiones || [],
          comunas: data.comunas || [],
          tipos: data.tipos || [],
          estados: data.estados || []
        });
      } catch (err) {
        console.error('Error cargando filtros:', err.message);
      } finally {
        setLoadingFilters(false);
      }
    };
    loadFilters();
  }, []);

  const hasAccess = user && (user.subscription_status === 'active' || user.plan === 'admin');

  const doSearch = async (page = 1) => {
    setSearchError('');
    setSearched(true);
    setSearching(true);

    try {
      const data = await searchTenders({
        q: q.trim() || undefined,
        date: code.trim() ? undefined : (date || undefined),
        code: code.trim() || undefined,
        estado: estado || undefined,
        region: region || undefined,
        comuna: comuna || undefined,
        tipo: tipo || undefined,
        page,
        limit
      });
      setTenders(data.Listado || []);
      setTotalResults(data.total || 0);
      setTotalPages(data.totalPages || 0);
      setCurrentPage(data.page || 1);
    } catch (err) {
      if (err.status === 403) {
        setSearchError('Tu suscripcion ha expirado. Accede a un plan para seguir buscando.');
      } else {
        setSearchError(err.message || 'Error al buscar licitaciones.');
      }
      setTenders([]);
      setTotalResults(0);
      setTotalPages(0);
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    doSearch(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    doSearch(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearFilters = () => {
    setQ('');
    setDate('');
    setCode('');
    setEstado('');
    setRegion('');
    setComuna('');
    setTipo('');
    setTenders([]);
    setSearched(false);
    setSearchError('');
    setCurrentPage(1);
    setTotalResults(0);
    setTotalPages(0);
  };

  // Calculate "Mostrando X-Y de Z"
  const startItem = totalResults > 0 ? (currentPage - 1) * limit + 1 : 0;
  const endItem = Math.min(currentPage * limit, totalResults);

  if (loadingUser) {
    return (
      <div className="page-container">
        <LoadingSpinner text="Cargando tu cuenta..." />
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        {/* PAYMENT SUCCESS */}
        {paymentMsg && (
          <div className="alert alert-success alert-dismissible">
            <span>Pago exitoso! Tu cuenta ha sido activada. Ya puedes buscar licitaciones sin limites.</span>
            <button className="alert-close" onClick={() => setPaymentMsg(false)}>&times;</button>
          </div>
        )}

        {/* USER INFO */}
        <div className="dashboard-header">
          <h1>Dashboard</h1>
          <p className="dashboard-email">{user?.email}</p>
          <div className="dashboard-badges">
            <span className={`badge badge-${user?.plan === 'pro' || user?.plan === 'admin' ? 'success' : 'default'}`}>
              Plan: {user?.plan?.toUpperCase()}
            </span>
            <span className={`badge badge-${hasAccess ? 'success' : 'warning'}`}>
              {hasAccess ? 'Acceso Activo' : 'Sin Suscripcion'}
            </span>
          </div>
        </div>

        {/* NO ACCESS */}
        {!hasAccess && (
          <div className="no-access-card">
            <div className="no-access-icon">&#128274;</div>
            <h2>No tienes suscripcion activa</h2>
            <p>Suscribete al plan Pro para buscar licitaciones sin limites.</p>
            <Link to="/planes" className="btn btn-primary btn-lg">
              Ver Planes
            </Link>
          </div>
        )}

        {/* SEARCH */}
        {hasAccess && (
          <>
            <div className="search-card">
              <h2>Buscar Licitaciones</h2>
              <form onSubmit={handleSearch} className="search-form">
                <div className="search-grid">
                  {/* Row 1: Keyword + Date + Code */}
                  <div className="form-group search-col-keyword">
                    <label htmlFor="q">Palabra clave</label>
                    <input
                      id="q"
                      type="text"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Ej: computadores, mantencion..."
                      disabled={searching}
                    />
                  </div>
                  <div className="form-group search-col-date">
                    <label htmlFor="date">Fecha cierre</label>
                    <input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      disabled={searching}
                    />
                  </div>
                  <div className="form-group search-col-code">
                    <label htmlFor="code">Codigo (opcional)</label>
                    <input
                      id="code"
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Ej: 1234-56-XX78"
                      disabled={searching}
                    />
                  </div>

                  {/* Row 2: Estado + Region + Comuna + Tipo */}
                  <div className="form-group search-col-estado">
                    <label htmlFor="estado">Estado</label>
                    <select
                      id="estado"
                      value={estado}
                      onChange={(e) => setEstado(e.target.value)}
                      disabled={searching || loadingFilters}
                    >
                      <option value="">Todos</option>
                      {filterOptions.estados.map(e => (
                        <option key={e} value={e}>{e}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group search-col-region">
                    <label htmlFor="region">Region</label>
                    <select
                      id="region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      disabled={searching || loadingFilters}
                    >
                      <option value="">Todas</option>
                      {filterOptions.regiones.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group search-col-comuna">
                    <label htmlFor="comuna">Comuna</label>
                    <select
                      id="comuna"
                      value={comuna}
                      onChange={(e) => setComuna(e.target.value)}
                      disabled={searching || loadingFilters}
                    >
                      <option value="">Todas</option>
                      {filterOptions.comunas.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group search-col-tipo">
                    <label htmlFor="tipo">Tipo</label>
                    <select
                      id="tipo"
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value)}
                      disabled={searching || loadingFilters}
                    >
                      <option value="">Todos</option>
                      {filterOptions.tipos.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Buttons */}
                <div className="search-actions">
                  <button type="submit" className="btn btn-primary search-btn" disabled={searching}>
                    {searching ? 'Buscando...' : 'Buscar'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline search-btn"
                    onClick={handleClearFilters}
                    disabled={searching}
                  >
                    Limpiar Filtros
                  </button>
                </div>
              </form>
            </div>

            {/* SEARCH ERROR */}
            {searchError && (
              <div className="alert alert-error">
                {searchError}
                {searchError.includes('expirado') && (
                  <Link to="/planes" className="btn btn-primary btn-sm" style={{ marginLeft: '12px' }}>
                    Ver Planes
                  </Link>
                )}
              </div>
            )}

            {/* LOADING */}
            {searching && <LoadingSpinner text="Buscando licitaciones..." />}

            {/* RESULTS */}
            {!searching && searched && tenders.length > 0 && (
              <div className="results-section">
                <div className="results-header">
                  <h3 className="results-count">
                    Mostrando {startItem}-{endItem} de {totalResults} licitaciones
                  </h3>
                </div>

                <div className="tenders-grid">
                  {tenders.map((t, i) => (
                    <TenderCard key={t.CodigoExterno || t.Codigo || i} tender={t} />
                  ))}
                </div>

                {/* PAGINATION */}
                {totalPages > 1 && (
                  <div className="pagination">
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                    >
                      Anterior
                    </button>
                    <span className="pagination-info">
                      Pagina {currentPage} de {totalPages}
                    </span>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= totalPages}
                    >
                      Siguiente
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* NO RESULTS */}
            {!searching && searched && tenders.length === 0 && !searchError && (
              <div className="no-results">
                <div className="no-results-icon">&#128269;</div>
                <h3>Sin resultados</h3>
                <p>No se encontraron licitaciones para los criterios ingresados. Intenta con otros filtros o palabras clave.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
