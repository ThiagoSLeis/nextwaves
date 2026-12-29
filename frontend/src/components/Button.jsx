import { Spinner } from './Feedback.jsx';

export default function Button({ variant = 'primary', loading, disabled, children, ...props }) {
  return (
    <button type="button" className={`btn ${variant}`} disabled={disabled || loading} aria-busy={loading} {...props}>
      {loading && <Spinner label="Aguarde" />}
      {children}
    </button>
  );
}