export default function PlanCard({ name, price, period, features, cta, highlighted, onCta, disabled }) {
  return (
    <div className={`plan-card ${highlighted ? 'plan-highlighted' : ''}`}>
      {highlighted && <span className="plan-badge">Recomendado</span>}
      <h3 className="plan-name">{name}</h3>
      <div className="plan-price">
        <span className="plan-amount">{price}</span>
        {period && <span className="plan-period">{period}</span>}
      </div>
      <ul className="plan-features">
        {features.map((f, i) => (
          <li key={i}>
            <span className="check-icon">&#10003;</span>
            {f}
          </li>
        ))}
      </ul>
      <button
        className={`btn ${highlighted ? 'btn-primary' : 'btn-outline'} btn-block`}
        onClick={onCta}
        disabled={disabled}
      >
        {cta}
      </button>
    </div>
  );
}
