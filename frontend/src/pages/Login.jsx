import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import Field, { PasswordField } from '../components/Field.jsx';
import { Alert } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { parseError, zodFields } from '../lib/errors.js';
import './Login.css';

const emailSchema = z.string().trim().pipe(z.email('Informe um email válido.'));
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Informe a senha.'),
});

export default function Login() {
  const { signIn } = useAuth();
  const formRef = useRef(null);
  const [values, setValues] = useState({ email: '', password: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendResult, setResendResult] = useState(null);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!blockedUntil) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [blockedUntil]);

  function change(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setFields((f) => ({ ...f, [name]: undefined }));
  }

  function showFields(next) {
    setFields(next);
    const first = Object.keys(next)[0];
    formRef.current?.elements[first]?.focus();
  }

  async function submit(e) {
    e.preventDefault();
    if (loading) return;
    setError('');
    setUnverified(false);
    setResendResult(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) return showFields(zodFields(parsed.error));
    setFields({});
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', parsed.data, { auth: false });
      signIn(data.accessToken, data.user); // a rota de visitante leva para "/"
    } catch (err) {
      const { code, message, fields: serverFields } = parseError(err);
      if (code === 'EMAIL_NOT_VERIFIED') setUnverified(true);
      else if (code === 'UNAUTHORIZED') setError('Email ou senha incorretos.');
      else {
        setError(message);
        if (code === 'VALIDATION_ERROR') showFields(serverFields);
      }
      setLoading(false);
    }
  }

  async function resend() {
    const parsed = emailSchema.safeParse(values.email);
    if (!parsed.success) return showFields({ email: 'Informe um email válido.' });
    setResending(true);
    setResendResult(null);

    try {
      await api.post('/auth/resend-verification', { email: parsed.data }, { auth: false });
      setSeconds(60);
      setBlockedUntil(Date.now() + 60000);
      setResendResult({
        type: 'success',
        text: 'Se houver uma confirmação pendente para esse email, você receberá um novo link.',
      });
    } catch (err) {
      const { message, fields: serverFields } = parseError(err);
      if (serverFields.email) showFields({ email: serverFields.email });
      setResendResult({ type: 'error', text: message });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout title="Entrar">
      {error && <Alert type="error">{error}</Alert>}

      {unverified && (
        <div className="login-unverified">
          <Alert>
            Falta confirmar seu email. Abra o link que enviamos ou peça um novo.
          </Alert>
          <Button variant="secondary" onClick={resend} loading={resending} disabled={seconds > 0}>
            {seconds > 0 ? `Reenviar em ${seconds} s` : 'Reenviar confirmação'}
          </Button>
          {resendResult && <Alert type={resendResult.type}>{resendResult.text}</Alert>}
        </div>
      )}

      <form ref={formRef} className="login-form" onSubmit={submit} noValidate>
        <Field label="Email" name="email" type="email" inputMode="email" autoComplete="email"
          autoCapitalize="none" spellCheck={false} value={values.email} onChange={change}
          error={fields.email} />
        <PasswordField label="Senha" name="password" autoComplete="current-password"
          value={values.password} onChange={change} error={fields.password} />
        <div className="login-forgot">
          <Link className="link" to="/forgot-password">Esqueci minha senha</Link>
        </div>
        <Button type="submit" loading={loading}>Entrar</Button>
      </form>

      <p className="muted login-register">
        Ainda não tem conta? <Link className="link" to="/register">Criar conta</Link>
      </p>
    </AuthLayout>
  );
}