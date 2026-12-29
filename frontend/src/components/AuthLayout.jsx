import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function AuthLayout({ title, children }) {
  return (
    <div className="auth">
      <div className="auth-theme"><ThemeToggle /></div>
      <Logo />
      <main className="card">
        <h1>{title}</h1>
        <div className="divider" aria-hidden="true">✦</div>
        {children}
      </main>
    </div>
  );
}