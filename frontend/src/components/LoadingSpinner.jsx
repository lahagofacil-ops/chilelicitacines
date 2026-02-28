export default function LoadingSpinner({ text }) {
  return (
    <div className="spinner-container">
      <div className="spinner"></div>
      {text && <p className="spinner-text">{text}</p>}
    </div>
  );
}
