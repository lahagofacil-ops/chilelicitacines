export default function TenderCard({ tender }) {
  const code = tender.CodigoExterno || tender.Codigo || '';
  const name = tender.Nombre || 'Sin nombre';
  const description = tender.Descripcion || '';
  const organism = tender.Comprador?.NombreOrganismo || tender.Organismo || '';
  const region = tender.Comprador?.RegionUnidad || tender.Region || '';
  const comuna = tender.Comprador?.ComunaUnidad || tender.Comuna || '';
  const status = tender.Estado || tender.CodigoEstado || '';
  const tipo = tender.Tipo || '';
  const closeDate = tender.FechaCierre || tender.Fechas?.FechaCierre || '';
  const publishDate = tender.Fechas?.FechaPublicacion || tender.FechaPublicacion || '';
  const amount = tender.MontoEstimado || tender.Estimacion || null;
  const moneda = tender.Moneda || 'CLP';

  const formatAmount = (val) => {
    if (!val || val === 0) return 'No especificado';
    return '$' + Number(val).toLocaleString('es-CL');
  };

  const formatDate = (val) => {
    if (!val) return '';
    try {
      const d = new Date(val);
      return d.toLocaleDateString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return val;
    }
  };

  const truncate = (text, max) => {
    if (!text) return '';
    return text.length > max ? text.substring(0, max) + '...' : text;
  };

  const statusClass = () => {
    const s = String(status).toLowerCase();
    if (s.includes('publicada')) return 'status-publicada';
    if (s.includes('cerrada')) return 'status-cerrada';
    if (s.includes('adjudicada')) return 'status-adjudicada';
    if (s.includes('desierta')) return 'status-desierta';
    if (s.includes('revocada')) return 'status-revocada';
    if (s.includes('suspendida')) return 'status-suspendida';
    return 'status-default';
  };

  const tipoClass = () => {
    const t = String(tipo).toUpperCase();
    if (['L1', 'LE', 'LP', 'LQ', 'LR'].includes(t)) return 'tipo-publica';
    if (['E2', 'CO', 'B2', 'H2', 'I2'].includes(t)) return 'tipo-privada';
    if (t === 'LS') return 'tipo-servicios';
    return 'tipo-default';
  };

  // Use UrlMercadoPublico from backend if available, fallback to constructed URL
  const mpUrl = tender.UrlMercadoPublico
    || `https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=${code}`;

  return (
    <div className="tender-card">
      <div className="tender-header">
        <div className="tender-header-left">
          {code && <span className="tender-code">{code}</span>}
          {tipo && (
            <span className={`tender-tipo ${tipoClass()}`}>{tipo}</span>
          )}
        </div>
        {status && (
          <span className={`tender-status ${statusClass()}`}>
            {status}
          </span>
        )}
      </div>
      <h3 className="tender-name">{name}</h3>
      {description && (
        <p className="tender-description">{truncate(description, 150)}</p>
      )}
      <div className="tender-details">
        {organism && (
          <div className="tender-detail">
            <span className="detail-label">Organismo</span>
            <span className="detail-value">{organism}</span>
          </div>
        )}
        {region && (
          <div className="tender-detail">
            <span className="detail-label">Region</span>
            <span className="detail-value">{region}{comuna ? `, ${comuna}` : ''}</span>
          </div>
        )}
        {publishDate && (
          <div className="tender-detail">
            <span className="detail-label">Publicacion</span>
            <span className="detail-value">{formatDate(publishDate)}</span>
          </div>
        )}
        {closeDate && (
          <div className="tender-detail">
            <span className="detail-label">Fecha Cierre</span>
            <span className="detail-value">{formatDate(closeDate)}</span>
          </div>
        )}
        <div className="tender-detail">
          <span className="detail-label">Monto Estimado</span>
          <span className="detail-value">{formatAmount(amount)} {moneda}</span>
        </div>
      </div>
      <a
        href={mpUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline btn-sm tender-link"
      >
        Ver en MercadoPublico
      </a>
    </div>
  );
}
