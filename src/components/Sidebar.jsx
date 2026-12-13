import { ChevronsLeft, ChevronsRight, LogOut, Search } from "lucide-react";
import { useContext, createContext, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useConfirmModal } from "./ConfirmModal";
import { initials } from "./ui";

const SidebarContext = createContext({ expanded: true });

/**
 * Barra lateral: riel oscuro fijo en todos los temas.
 * Navegación tipográfica agrupada por secciones; el elemento activo
 * se marca con una barra de acento a la izquierda.
 */
export default function Sidebar({ children }) {
  const [expanded, setExpanded] = useState(() => localStorage.getItem('sidebarExpanded') !== 'false');
  const [stats, setStats] = useState({ activeUsers: 0, expiringSoon: 0 });
  const { user, logout } = useAuth();
  const { confirm, ConfirmModal } = useConfirmModal();

  useEffect(() => {
    localStorage.setItem('sidebarExpanded', String(expanded));
  }, [expanded]);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const users = await window.electron.users.getAll();
        const activeUsers = users.filter(u => u.activo && u.membership?.daysRemaining > 0).length;
        const expiringSoon = users.filter(u => u.membership?.daysRemaining > 0 && u.membership?.daysRemaining <= 7).length;
        setStats({ activeUsers, expiringSoon });
      } catch (error) {
        console.error('Error loading sidebar stats:', error);
      }
    };
    loadStats();
    const interval = setInterval(loadStats, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    const confirmed = await confirm({
      title: 'Cerrar sesión',
      message: 'Se cerrará la sesión actual en este equipo.',
      confirmText: 'Cerrar sesión',
      cancelText: 'Cancelar',
      type: 'warning'
    });
    if (confirmed) logout();
  };

  const openSearch = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  };

  const displayName = user?.nombre || user?.username || 'Admin';
  const roleLabel = user?.rol === 'admin' ? 'Administrador' : user?.rol === 'recepcion' ? 'Recepción' : (user?.rol || 'Administrador');

  return (
    <>
      <aside
        className={`h-screen shrink-0 flex flex-col bg-rail text-rail-ink transition-[width] duration-200 ${expanded ? 'w-[232px]' : 'w-[64px]'}`}
        style={{ WebkitAppRegion: "drag" }}
      >
        {/* Marca */}
        <div className={`h-16 flex items-center ${expanded ? 'px-5 justify-between' : 'justify-center'}`}>
          {expanded ? (
            <div className="leading-none select-none">
              <span className="font-display text-[26px] tracking-tight">GYM</span>
              <span className="font-display text-[26px] text-accent">.</span>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-rail-muted">Control de acceso</p>
            </div>
          ) : (
            <span className="font-display text-[22px] select-none">G<span className="text-accent">.</span></span>
          )}
          {expanded && (
            <button
              style={{ WebkitAppRegion: "no-drag" }}
              onClick={() => setExpanded(false)}
              className="p-1.5 rounded text-rail-muted hover:text-rail-ink hover:bg-rail-2 transition-colors"
              title="Contraer menú"
            >
              <ChevronsLeft size={16} />
            </button>
          )}
        </div>

        {/* Buscar */}
        <div className={`pb-3 ${expanded ? 'px-3' : 'px-2'}`}>
          <button
            onClick={openSearch}
            style={{ WebkitAppRegion: "no-drag" }}
            className={`w-full h-9 flex items-center gap-2 rounded border border-rail-2 text-rail-muted hover:text-rail-ink hover:border-rail-muted/50 transition-colors ${expanded ? 'px-3' : 'justify-center'}`}
            title="Buscar (Ctrl+K)"
          >
            <Search size={15} />
            {expanded && (
              <>
                <span className="text-[13px] flex-1 text-left">Buscar</span>
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rail-2">Ctrl K</kbd>
              </>
            )}
          </button>
        </div>

        {/* Navegación */}
        <SidebarContext.Provider value={{ expanded }}>
          <nav className="flex-1 overflow-y-auto overflow-x-hidden pb-2">
            <ul>{children}</ul>
          </nav>
        </SidebarContext.Provider>

        {/* Actividad */}
        {expanded && (
          <div className="mx-3 mb-3 grid grid-cols-2 border border-rail-2 rounded">
            <div className="px-3 py-2.5 border-r border-rail-2">
              <p className="text-[10px] uppercase tracking-[0.12em] text-rail-muted">Activos</p>
              <p className="font-display num text-[22px] mt-1">{stats.activeUsers}</p>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-[0.12em] text-rail-muted">Por vencer</p>
              <p className={`font-display num text-[22px] mt-1 ${stats.expiringSoon > 0 ? 'text-accent' : ''}`}>{stats.expiringSoon}</p>
            </div>
          </div>
        )}

        {!expanded && (
          <button
            style={{ WebkitAppRegion: "no-drag" }}
            onClick={() => setExpanded(true)}
            className="mx-auto mb-3 p-2 rounded text-rail-muted hover:text-rail-ink hover:bg-rail-2 transition-colors"
            title="Expandir menú"
          >
            <ChevronsRight size={16} />
          </button>
        )}

        {/* Usuario */}
        <div className={`border-t border-rail-2 flex items-center gap-3 ${expanded ? 'px-4 py-3' : 'flex-col py-3'}`}>
          <div className="w-8 h-8 shrink-0 rounded bg-rail-2 flex items-center justify-center text-xs font-bold">
            {initials(displayName)}
          </div>
          {expanded && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[13px] font-semibold truncate">{displayName}</p>
              <p className="text-[11px] text-rail-muted truncate">{roleLabel}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            style={{ WebkitAppRegion: "no-drag" }}
            className="p-1.5 rounded text-rail-muted hover:text-rail-ink hover:bg-rail-2 transition-colors"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <ConfirmModal />
    </>
  );
}

/** Encabezado de grupo dentro del menú */
export function SidebarSection({ label }) {
  const { expanded } = useContext(SidebarContext);
  if (!expanded) return <li className="mx-4 my-3 border-t border-rail-2" aria-hidden />;
  return (
    <li className="px-5 pt-5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-rail-muted select-none">
      {label}
    </li>
  );
}

export function SidebarItem({ icon, text, to = "#", active, alert }) {
  const { expanded } = useContext(SidebarContext);

  return (
    <li>
      <Link
        to={to}
        style={{ WebkitAppRegion: "no-drag" }}
        title={expanded ? undefined : text}
        className={`group relative flex items-center h-9 text-[13.5px] transition-colors
          ${expanded ? 'px-5 gap-3' : 'justify-center'}
          ${active ? 'bg-rail-2 text-rail-ink font-semibold' : 'text-rail-muted hover:text-rail-ink'}`}
      >
        <span className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r ${active ? 'bg-accent' : 'bg-transparent'}`} />
        <span className="shrink-0 [&>svg]:w-[17px] [&>svg]:h-[17px]">{icon}</span>
        {expanded && <span className="truncate">{text}</span>}
        {alert && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent" />}
      </Link>
    </li>
  );
}
