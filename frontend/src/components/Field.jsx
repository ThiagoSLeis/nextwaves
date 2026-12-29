import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Field({ label, error, as: Tag = 'input', action, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        <Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
        {action}
      </div>
      {error && <p id={`${id}-error`} className="error-text" role="alert">{error}</p>}
    </div>
  );
}

export const TextArea = (props) => <Field as="textarea" rows={4} {...props} />;

export function PasswordField({ revealable = true, ...props }) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <Field
      {...props}
      type={show ? 'text' : 'password'}
      action={revealable && (
        <button type="button" className="icon-btn" onClick={() => setShow(!show)}
          aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
          <Icon size={20} aria-hidden="true" />
        </button>
      )}
    />
  );
}