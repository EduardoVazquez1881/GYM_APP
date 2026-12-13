import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Spinner } from '../components/ui';

function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Completa usuario y contraseña.');
      return;
    }

    setLoading(true);
    const result = await login(username.trim(), password);
    setLoading(false);

    if (!result.success) {
      setError(result.message || 'No se pudo iniciar sesión.');
    }
  };

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[minmax(320px,44%)_1fr] bg-bg" style={{ WebkitAppRegion: 'no-drag' }}>
      {/* Panel de marca */}
      <aside className="hidden md:flex flex-col justify-between bg-rail text-rail-ink px-12 py-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rail-muted">Sistema de gestión</p>
        <div>
          <h1 className="font-display text-[120px] leading-[0.82] tracking-tight">
            GYM<span className="text-accent">.</span>
          </h1>
          <p className="mt-6 max-w-xs text-rail-muted text-[15px] leading-relaxed">
            Control de acceso, membresías y equipo del gimnasio en un solo lugar.
          </p>
        </div>
        <div className="flex items-center justify-between text-[12px] text-rail-muted">
          <span>© {year}</span>
          <span className="font-mono">v1.0</span>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <p className="md:hidden font-display text-[56px] mb-8">GYM<span className="text-accent">.</span></p>
          <p className="eyebrow">Acceso</p>
          <h2 className="font-display text-[40px] mt-2">Iniciar sesión</h2>
          <p className="mt-2 text-ink-2">Usa tu cuenta de recepción o administrador.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="field-label" htmlFor="username">Usuario</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                className="input h-11"
                disabled={loading}
                style={{ WebkitAppRegion: 'no-drag' }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="password">Contraseña</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="input h-11 pr-11"
                  disabled={loading}
                  style={{ WebkitAppRegion: 'no-drag' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  style={{ WebkitAppRegion: 'no-drag' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-[13px] text-bad border-l-2 border-bad pl-3 py-0.5" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full justify-between">
              {loading ? (
                <>
                  <span>Entrando…</span>
                  <Spinner size={16} />
                </>
              ) : (
                <>
                  <span>Entrar</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
