import { useState } from 'react';
import { useTheme, themes } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import {
  Lock,
  Eye,
  EyeOff,
  Save,
  User,
  Database,
  Download,
  Palette,
  Shield,
  Check,
} from 'lucide-react';
import { Page, PageHeader, Badge, Field, Spinner, initials } from '../components/ui';

function SettingsPage() {
  const { theme, currentTheme, setTheme } = useTheme();
  const { user, changePassword } = useAuth();
  const notification = useNotification();

  const [activeTab, setActiveTab] = useState('account');
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notification.error('Las contraseñas no coinciden');
      return;
    }

    if (passwordForm.newPassword.length < 4) {
      notification.error('La contraseña debe tener al menos 4 caracteres');
      return;
    }

    setSaving(true);
    const result = await changePassword(passwordForm.newPassword);
    setSaving(false);

    if (result.success) {
      notification.success('Contraseña actualizada correctamente');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } else {
      notification.error(result.message || 'Error al cambiar la contraseña');
    }
  };

  const handleExportData = async () => {
    try {
      const users = await window.electron.users.getAll();
      const memberships = await window.electron.memberships.getAll();

      const data = {
        exportDate: new Date().toISOString(),
        users,
        memberships,
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gym_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      notification.success('Datos exportados correctamente');
    } catch {
      notification.error('Error al exportar los datos');
    }
  };

  const navTabs = [
    { id: 'account', label: 'Mi cuenta', icon: User },
    { id: 'security', label: 'Seguridad', icon: Shield },
    { id: 'appearance', label: 'Temas', icon: Palette },
    { id: 'data', label: 'Datos', icon: Database },
  ];

  const passwordsMismatch =
    Boolean(passwordForm.confirmPassword) && passwordForm.newPassword !== passwordForm.confirmPassword;
  const passwordsMatch =
    Boolean(passwordForm.confirmPassword) && passwordForm.newPassword === passwordForm.confirmPassword;

  return (
    <Page>
      <PageHeader
        eyebrow="Sistema"
        title="Configuración"
        description="Administra tu cuenta, seguridad, apariencia y respaldo de datos."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Navegación lateral */}
        <nav className="lg:col-span-3 panel p-1.5" aria-label="Secciones de configuración">
          <ul className="space-y-0.5">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-left text-[13.5px] font-medium transition-colors ${
                      isActive
                        ? 'bg-surface-2 text-ink font-semibold'
                        : 'text-ink-2 hover:bg-surface-2/60 hover:text-ink'
                    }`}
                  >
                    <Icon size={16} className={isActive ? 'text-accent' : 'text-muted'} />
                    <span>{tab.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Contenido principal */}
        <section className="lg:col-span-9 panel overflow-hidden">
          {/* Tab: Mi Cuenta */}
          {activeTab === 'account' && (
            <div>
              <div className="panel-head">
                <h2 className="panel-title">Información de la cuenta</h2>
              </div>

              <div className="p-6 flex items-center gap-4">
                <div className="w-14 h-14 rounded bg-surface-2 text-ink flex items-center justify-center font-display text-2xl shrink-0">
                  {initials(user?.nombre || user?.username || '')}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-semibold text-ink truncate">
                      {user?.nombre || user?.username}
                    </h3>
                    <Badge tone={user?.rol === 'admin' ? 'accent' : 'info'}>
                      {user?.rol === 'admin' ? 'Administrador' : 'Recepción'}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-muted mt-1">@{user?.username}</p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line border-t border-line bg-bg">
                <div className="px-6 py-4">
                  <dt className="eyebrow">Usuario</dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-ink">{user?.username || '—'}</dd>
                </div>
                <div className="px-6 py-4">
                  <dt className="eyebrow">Rol</dt>
                  <dd className="mt-1.5 text-sm font-medium text-ink">
                    {user?.rol === 'admin' ? 'Administrador' : 'Recepción'}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Tab: Seguridad */}
          {activeTab === 'security' && (
            <div>
              <div className="panel-head">
                <h2 className="panel-title">Cambiar contraseña</h2>
              </div>

              <form onSubmit={handlePasswordChange} className="p-6 max-w-md space-y-5">
                <Field label="Nueva contraseña" required hint="Mínimo 4 caracteres.">
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-muted pointer-events-none">
                      <Lock size={15} />
                    </span>
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="input pl-9 pr-10"
                      placeholder="••••••••"
                    />
                    <span className="absolute inset-y-0 right-1 flex items-center">
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                        className="icon-btn"
                        aria-label={showPasswords.new ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showPasswords.new ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </span>
                  </div>
                </Field>

                <Field
                  label="Confirmar contraseña"
                  required
                  error={passwordsMismatch ? 'Las contraseñas no coinciden' : null}
                >
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3 flex items-center text-muted pointer-events-none">
                      <Lock size={15} />
                    </span>
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className={`input pl-9 pr-10 ${passwordsMismatch ? 'is-invalid' : ''}`}
                      placeholder="••••••••"
                    />
                    <span className="absolute inset-y-0 right-1 flex items-center">
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                        className="icon-btn"
                        aria-label={showPasswords.confirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                      >
                        {showPasswords.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </span>
                  </div>
                  {passwordsMatch && (
                    <p className="mt-1.5 text-xs text-ok flex items-center gap-1">
                      <Check size={13} /> Las contraseñas coinciden
                    </p>
                  )}
                </Field>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={saving || !passwordForm.newPassword || !passwordForm.confirmPassword}
                    className="btn btn-accent"
                  >
                    {saving ? (
                      <>
                        <Spinner size={15} />
                        Guardando…
                      </>
                    ) : (
                      <>
                        <Save size={15} />
                        Cambiar contraseña
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab: Apariencia */}
          {activeTab === 'appearance' && (
            <div>
              <div className="panel-head">
                <h2 className="panel-title">Temas de la aplicación</h2>
                <span className="text-xs text-muted">
                  Activo: <span className="font-medium text-ink">{theme.name}</span>
                </span>
              </div>

              <div className="p-6">
                <p className="text-sm text-ink-2 mb-5">
                  Selecciona una paleta para la interfaz. El cambio se aplica de inmediato y se guarda localmente.
                </p>

                {/* Grid de temas con muestra arquitectónica */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.values(themes).map((t) => {
                    const isSelected = currentTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTheme(t.id);
                          notification.success(`Tema "${t.name}" aplicado`);
                        }}
                        className={`text-left p-4 rounded-md border transition-colors ${
                          isSelected
                            ? 'border-line-strong bg-surface-2/40'
                            : 'border-line bg-surface hover:border-ink-2'
                        }`}
                      >
                        {/* Muestra visual construida con t.swatch */}
                        <div
                          className="w-full h-24 rounded border border-line overflow-hidden flex mb-3.5"
                          style={{ backgroundColor: t.swatch.bg }}
                        >
                          {/* Mini riel lateral */}
                          <div
                            className="w-10 shrink-0 p-2 flex flex-col justify-between"
                            style={{ backgroundColor: t.swatch.rail }}
                          >
                            <div
                              className="w-full h-1.5 rounded-sm"
                              style={{ backgroundColor: t.swatch.accent }}
                            />
                            <div className="space-y-1.5">
                              <div
                                className="w-full h-1 rounded-sm"
                                style={{ backgroundColor: t.swatch.surface, opacity: 0.35 }}
                              />
                              <div
                                className="w-3/4 h-1 rounded-sm"
                                style={{ backgroundColor: t.swatch.surface, opacity: 0.2 }}
                              />
                              <div
                                className="w-4/5 h-1 rounded-sm"
                                style={{ backgroundColor: t.swatch.surface, opacity: 0.2 }}
                              />
                            </div>
                          </div>

                          {/* Mini lienzo + superficie + acento */}
                          <div className="flex-1 p-2.5 flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <div
                                className="h-2 w-16 rounded-sm"
                                style={{ backgroundColor: t.swatch.ink, opacity: 0.8 }}
                              />
                              <div
                                className="h-2 w-7 rounded-sm"
                                style={{ backgroundColor: t.swatch.accent }}
                              />
                            </div>
                            <div
                              className="flex-1 rounded-sm p-2 flex flex-col justify-between"
                              style={{
                                backgroundColor: t.swatch.surface,
                                border: `1px solid ${t.swatch.ink}22`,
                              }}
                            >
                              <div
                                className="h-1.5 w-2/3 rounded-sm"
                                style={{ backgroundColor: t.swatch.ink, opacity: 0.55 }}
                              />
                              <div className="flex items-center gap-1.5">
                                <div
                                  className="h-1.5 flex-1 rounded-sm"
                                  style={{ backgroundColor: t.swatch.ink, opacity: 0.18 }}
                                />
                                <div
                                  className="h-1.5 w-6 rounded-sm"
                                  style={{ backgroundColor: t.swatch.accent }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Metadatos del tema */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-ink">{t.name}</span>
                          {isSelected ? (
                            <Badge tone="accent" dot={false}>
                              <Check size={11} /> Activo
                            </Badge>
                          ) : (
                            <Badge dot={false}>{t.isDark ? 'Oscuro' : 'Claro'}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-1">{t.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Detalle de tokens del tema actual */}
                <div className="mt-6 pt-5 border-t border-line">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <p className="eyebrow">Paleta activa · {theme.name}</p>
                    <span className="text-xs text-muted">
                      {theme.isDark ? 'Modo oscuro' : 'Modo claro'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      { label: 'Fondo', hex: theme.swatch.bg },
                      { label: 'Superficie', hex: theme.swatch.surface },
                      { label: 'Tinta', hex: theme.swatch.ink },
                      { label: 'Riel', hex: theme.swatch.rail },
                      { label: 'Acento', hex: theme.swatch.accent },
                    ].map((token) => (
                      <div key={token.label} className="flex items-center gap-2.5 px-2.5 py-2 rounded border border-line bg-bg">
                        <span
                          className="w-5 h-5 rounded-sm border border-line shrink-0"
                          style={{ backgroundColor: token.hex }}
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-ink truncate">{token.label}</p>
                          <p className="font-mono text-[10px] text-muted uppercase">{token.hex}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab: Datos */}
          {activeTab === 'data' && (
            <div>
              <div className="panel-head">
                <h2 className="panel-title">Gestión de datos</h2>
              </div>

              <div className="divide-y divide-line">
                <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-lg">
                    <h3 className="font-semibold text-ink">Exportar respaldo</h3>
                    <p className="text-sm text-ink-2 mt-1">
                      Descarga una copia en formato JSON con todos los usuarios y membresías registrados.
                    </p>
                  </div>
                  <button onClick={handleExportData} className="btn btn-primary">
                    <Download size={15} />
                    Exportar a JSON
                  </button>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2">
                    <Database size={15} className="text-muted" />
                    <h3 className="font-semibold text-ink">Base de datos local</h3>
                  </div>
                  <p className="text-sm text-ink-2 mt-1.5">
                    Motor SQLite con <span className="font-mono text-xs text-ink">better-sqlite3</span>.
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Los datos se almacenan localmente en tu equipo y están protegidos por el sistema operativo.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}

export default SettingsPage;
