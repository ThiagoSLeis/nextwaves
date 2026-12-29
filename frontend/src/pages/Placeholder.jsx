import { Link } from 'react-router';
import { LogOut } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function PublicPage({ title }) {
  return (
    <AuthLayout title={title}>
      <p className="muted">Tela em construção.</p>
      <Link className="link" to="/login">Ir para o login</Link>
    </AuthLayout>
  );
}

export function PrivatePage({ title }) {
  const { user, signOut } = useAuth();
  return (
    <div className="shell">
      <header className="topbar">
        <Logo />
        <nav aria-label="Principal">
          <Link className="link" to="/">Tarefas</Link>
          <Link className="link" to="/account">Conta</Link>
          <ThemeToggle />
          <Button variant="secondary" onClick={signOut}>
            <LogOut size={18} aria-hidden="true" /> Sair
          </Button>
        </nav>
      </header>
      <main className="card">
        <h1>{title}</h1>
        <p className="muted">Olá, {user.name}. Tela em construção.</p>
      </main>
    </div>
  );
}