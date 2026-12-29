import { Navigate, Outlet, Route, Routes } from 'react-router';
import { useAuth } from './context/AuthContext.jsx';
import { Alert, Spinner } from './components/Feedback.jsx';
import Button from './components/Button.jsx';
import AuthLayout from './components/AuthLayout.jsx';
import Login from './pages/Login.jsx';
import { PublicPage, PrivatePage } from './pages/Placeholder.jsx';

function Guard({ guest = false }) {
  const { status, error, retry } = useAuth();

  if (status === 'loading') return <main className="center"><Spinner label="Carregando sessão" /></main>;
  if (status === 'offline')
    return (
      <AuthLayout title="Sem resposta">
        <Alert type="error">{error}</Alert>
        <Button onClick={retry}>Tentar novamente</Button>
      </AuthLayout>
    );

  const logged = status === 'authenticated';
  if (guest && logged) return <Navigate to="/" replace />;
  if (!guest && !logged) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Guard guest />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<PublicPage key="register" title="Criar conta" />} />
        <Route path="/forgot-password" element={<PublicPage key="forgot" title="Recuperar senha" />} />
      </Route>
      <Route path="/verify-email" element={<PublicPage key="verify" title="Verificar email" />} />
      <Route path="/reset-password" element={<PublicPage key="reset" title="Redefinir senha" />} />
      <Route path="/confirm-email-change" element={<PublicPage key="change" title="Confirmar novo email" />} />
      <Route element={<Guard />}>
        <Route path="/" element={<PrivatePage key="home" title="Tarefas" />} />
        <Route path="/account" element={<PrivatePage key="account" title="Minha conta" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}