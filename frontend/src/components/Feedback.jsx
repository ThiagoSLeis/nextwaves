export const Spinner = ({ label = 'Carregando' }) => (
  <span className="spinner" role="status" aria-label={label} />
);

export const Alert = ({ type = 'info', children }) => (
  <div className={`alert ${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>
);