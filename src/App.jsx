import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import Sidebar, { SidebarItem, SidebarSection } from "./components/Sidebar";
import GlobalSearch from "./components/GlobalSearch";
import { LayoutDashboard, Settings, Users, CreditCard, ShieldCheck, UserCheck, Dumbbell } from "lucide-react";
import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import MembershipsPage from "./pages/MembershipsPage";
import AdminsPage from "./pages/AdminsPage";
import SettingsPage from "./pages/SettingsPage";
import CheckinPage from "./pages/CheckinPage";
import MachinesPage from "./pages/MachinesPage";
import LoginPage from "./pages/LoginPage";
import { useAuth } from "./context/AuthContext";
import { Spinner } from "./components/ui";

function isTypingTarget(el) {
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const nipBufferRef = useRef('');
  const nipTimeoutRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+K: búsqueda global
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }

      // La página de check-in maneja sus propias teclas (en fase de captura) y marca
      // el evento con preventDefault. Así cada dígito se procesa una sola vez.
      if (e.defaultPrevented || location.pathname === '/checkin') return;
      if (e.ctrlKey || e.metaKey || e.altKey || searchOpen) return;
      if (isTypingTarget(document.activeElement)) return;
      if (!/^[0-9]$/.test(e.key)) return;

      // Desde cualquier otra pantalla: escribir un dígito abre el check-in
      // y le pasa lo que se lleve tecleado.
      e.preventDefault();
      nipBufferRef.current = (nipBufferRef.current + e.key).slice(0, 4);
      clearTimeout(nipTimeoutRef.current);
      nipTimeoutRef.current = setTimeout(() => { nipBufferRef.current = ''; }, 1500);

      navigate('/checkin', {
        state: { initialNip: nipBufferRef.current, nipSeq: Date.now() + Math.random() },
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, location.pathname, searchOpen]);

  // Al llegar a check-in el buffer ya fue entregado: reiniciarlo
  useEffect(() => {
    if (location.pathname === '/checkin') {
      nipBufferRef.current = '';
      clearTimeout(nipTimeoutRef.current);
    }
  }, [location.pathname]);

  useEffect(() => () => clearTimeout(nipTimeoutRef.current), []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-bg text-muted">
        <Spinner size={22} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const isAdmin = user?.rol === 'admin';
  const is = (p) => location.pathname === p;

  return (
    <div className="flex h-screen overflow-hidden bg-bg text-ink">
      <Sidebar>
        <SidebarSection label="Operación" />
        <SidebarItem icon={<LayoutDashboard />} text="Resumen" to="/" active={is("/")} />
        <SidebarItem icon={<UserCheck />} text="Check-in" to="/checkin" active={is("/checkin")} />

        <SidebarSection label="Gestión" />
        <SidebarItem icon={<Users />} text="Usuarios" to="/users" active={is("/users")} />
        <SidebarItem icon={<CreditCard />} text="Membresías" to="/memberships" active={is("/memberships")} />
        <SidebarItem icon={<Dumbbell />} text="Máquinas" to="/machines" active={is("/machines")} />

        <SidebarSection label="Sistema" />
        {isAdmin && (
          <SidebarItem icon={<ShieldCheck />} text="Usuarios del sistema" to="/admins" active={is("/admins")} />
        )}
        <SidebarItem icon={<Settings />} text="Configuración" to="/settings" active={is("/settings")} />
      </Sidebar>

      <main className="flex-1 overflow-auto">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/checkin" element={<CheckinPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/memberships" element={<MembershipsPage />} />
          <Route path="/machines" element={<MachinesPage />} />
          {isAdmin && <Route path="/admins" element={<AdminsPage />} />}
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>

      <GlobalSearch isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

export default App;
