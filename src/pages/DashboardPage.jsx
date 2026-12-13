import { useState, useEffect, useMemo } from 'react';
import { Users, RefreshCw } from 'lucide-react';
import { Page, PageHeader, StatStrip, Badge, EmptyState, Spinner, initials } from '../components/ui';

const FILTER_OPTIONS = [
  { id: 'all', label: 'Todos' },
  { id: 'active', label: 'Activa' },
  { id: 'expiring', label: 'Por vencer' },
  { id: 'expired', label: 'Vencida' },
  { id: 'noMembership', label: 'Sin membresía' },
];

function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    totalMemberships: 0,
    activeMemberships: 0,
    usersWithMembership: 0,
    usersWithoutMembership: 0,
    expiringToday: 0,
    expiringSoon: 0,
    expiredMemberships: 0,
    newUsersToday: 0,
    newUsersThisWeek: 0,
    newUsersThisMonth: 0,
    revenue: {
      today: 0,
      week: 0,
      month: 0,
    },
  });
  const [users, setUsers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [currentlyInGym, setCurrentlyInGym] = useState([]);
  const [checkinStats, setCheckinStats] = useState(null);
  const [filter, setFilter] = useState('all'); // all, active, expiring, expired, noMembership
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadData();
    // Actualizar cada 30 segundos
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setIsRefreshing(true);
      const [usersData, membershipsData, inGymData, statsData] = await Promise.all([
        window.electron.users.getAll(),
        window.electron.memberships.getAll(),
        window.electron.checkins.getCurrentlyInGym(),
        window.electron.checkins.getStats('today'),
      ]);

      setUsers(usersData);
      setMemberships(membershipsData);
      setCurrentlyInGym(inGymData);
      setCheckinStats(statsData);
      calculateStats(usersData, membershipsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const calculateStats = (usersData, membershipsData) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    // Estadísticas de usuarios
    const activeUsers = usersData.filter((u) => u.activo);
    const inactiveUsers = usersData.filter((u) => !u.activo);
    const usersWithMembership = usersData.filter((u) => u.membership);
    const usersWithoutMembership = usersData.filter((u) => !u.membership);

    // Membresías por vencer
    const expiringToday = usersData.filter((u) => {
      if (!u.membership) return false;
      const endDate = new Date(u.membership.endDate);
      return endDate.toDateString() === today.toDateString();
    });

    const expiringSoon = usersData.filter((u) => {
      if (!u.membership) return false;
      const daysRemaining = u.membership.daysRemaining;
      return daysRemaining > 0 && daysRemaining <= 7;
    });

    const expiredMemberships = usersData.filter((u) => {
      if (!u.membership) return false;
      return u.membership.daysRemaining <= 0;
    });

    // Nuevos usuarios
    const newUsersToday = usersData.filter((u) => {
      const createdAt = new Date(u.createdAt);
      return createdAt >= today;
    });

    const newUsersThisWeek = usersData.filter((u) => {
      const createdAt = new Date(u.createdAt);
      return createdAt >= weekAgo;
    });

    const newUsersThisMonth = usersData.filter((u) => {
      const createdAt = new Date(u.createdAt);
      return createdAt >= monthAgo;
    });

    // Calcular ingresos estimados (basado en membresías activas)
    let revenueToday = 0;
    let revenueWeek = 0;
    let revenueMonth = 0;

    usersData.forEach((u) => {
      if (u.membership) {
        const membershipInfo = membershipsData.find((m) => m.id === u.membership.id);
        if (membershipInfo) {
          const startDate = new Date(u.membership.startDate);
          if (startDate >= today) revenueToday += membershipInfo.precio;
          if (startDate >= weekAgo) revenueWeek += membershipInfo.precio;
          if (startDate >= monthAgo) revenueMonth += membershipInfo.precio;
        }
      }
    });

    setStats({
      totalUsers: usersData.length,
      activeUsers: activeUsers.length,
      inactiveUsers: inactiveUsers.length,
      totalMemberships: membershipsData.length,
      activeMemberships: membershipsData.filter((m) => m.activo).length,
      usersWithMembership: usersWithMembership.length,
      usersWithoutMembership: usersWithoutMembership.length,
      expiringToday: expiringToday.length,
      expiringSoon: expiringSoon.length,
      expiredMemberships: expiredMemberships.length,
      newUsersToday: newUsersToday.length,
      newUsersThisWeek: newUsersThisWeek.length,
      newUsersThisMonth: newUsersThisMonth.length,
      revenue: {
        today: revenueToday,
        week: revenueWeek,
        month: revenueMonth,
      },
    });
  };

  // Memoized filtered users para mejor rendimiento
  const filteredUsers = useMemo(() => {
    let filtered = users;

    switch (filter) {
      case 'active':
        filtered = users.filter((u) => u.membership && u.membership.daysRemaining > 0);
        break;
      case 'expiring':
        filtered = users.filter((u) => u.membership && u.membership.daysRemaining > 0 && u.membership.daysRemaining <= 7);
        break;
      case 'expired':
        filtered = users.filter((u) => u.membership && u.membership.daysRemaining <= 0);
        break;
      case 'noMembership':
        filtered = users.filter((u) => !u.membership);
        break;
      default:
        filtered = users;
    }

    return filtered.slice(0, 10);
  }, [users, filter]);

  // Memoized membership distribution para gráfico
  const membershipDistribution = useMemo(() => {
    const activeMemberships = memberships.filter((m) => m.activo);
    const distribution = activeMemberships.map((membership) => {
      const usersWithThis = users.filter((u) => u.membership?.id === membership.id).length;
      const percentage = stats.totalUsers > 0 ? (usersWithThis / stats.totalUsers) * 100 : 0;
      return {
        ...membership,
        userCount: usersWithThis,
        percentage,
      };
    });

    // Ordenar por cantidad de usuarios
    return distribution.sort((a, b) => b.userCount - a.userCount);
  }, [memberships, users, stats.totalUsers]);

  // Calcular el máximo para las barras del gráfico
  const maxUsers = useMemo(() => {
    const max = Math.max(...membershipDistribution.map((m) => m.userCount), stats.usersWithoutMembership);
    return max || 1;
  }, [membershipDistribution, stats.usersWithoutMembership]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <Page>
        <div className="flex items-center justify-center min-h-[60vh] text-muted">
          <Spinner size={24} />
        </div>
      </Page>
    );
  }

  const withoutMembershipPct =
    stats.totalUsers > 0 ? ((stats.usersWithoutMembership / stats.totalUsers) * 100).toFixed(1) : '0.0';
  const withoutMembershipWidth = maxUsers > 0 ? (stats.usersWithoutMembership / maxUsers) * 100 : 0;

  return (
    <Page>
      <PageHeader
        eyebrow="Operación"
        title="Dashboard"
        description={`${stats.totalUsers} ${stats.totalUsers === 1 ? 'usuario registrado' : 'usuarios registrados'} · ${stats.activeUsers} activos`}
        actions={
          <button onClick={loadData} disabled={isRefreshing} className="btn btn-outline">
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Actualizando…' : 'Actualizar'}</span>
          </button>
        }
      />

      {/* Estadísticas principales */}
      <StatStrip
        className="mb-6"
        items={[
          {
            label: 'Total usuarios',
            value: stats.totalUsers,
            hint: `+${stats.newUsersThisMonth} este mes`,
          },
          {
            label: 'Membresías activas',
            value: stats.usersWithMembership,
            tone: 'ok',
            hint: `${stats.usersWithoutMembership} sin membresía`,
          },
          {
            label: 'Por vencer (7 días)',
            value: stats.expiringSoon,
            tone: stats.expiringSoon > 0 ? 'warn' : undefined,
            hint: `${stats.expiringToday} vencen hoy`,
          },
          {
            label: 'Ingresos del mes',
            value: formatCurrency(stats.revenue.month),
            tone: 'accent',
            hint: `${formatCurrency(stats.revenue.today)} hoy`,
          },
        ]}
      />

      {/* Resumen del día + Distribución de membresías */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <section className="lg:col-span-4 panel overflow-hidden flex flex-col">
          <div className="panel-head">
            <h2 className="panel-title">Resumen del día</h2>
          </div>
          <dl className="divide-y divide-line flex-1">
            <div className="flex items-baseline justify-between px-4 py-3.5">
              <dt className="text-sm text-ink-2">Vencen hoy</dt>
              <dd className={`font-display num text-2xl ${stats.expiringToday > 0 ? 'text-warn' : 'text-ink'}`}>
                {stats.expiringToday}
              </dd>
            </div>
            <div className="flex items-baseline justify-between px-4 py-3.5">
              <dt className="text-sm text-ink-2">Membresías vencidas</dt>
              <dd className={`font-display num text-2xl ${stats.expiredMemberships > 0 ? 'text-bad' : 'text-ink'}`}>
                {stats.expiredMemberships}
              </dd>
            </div>
            <div className="flex items-baseline justify-between px-4 py-3.5">
              <dt className="text-sm text-ink-2">Nuevos hoy</dt>
              <dd className={`font-display num text-2xl ${stats.newUsersToday > 0 ? 'text-ok' : 'text-ink'}`}>
                {stats.newUsersToday}
              </dd>
            </div>
            <div className="flex items-baseline justify-between px-4 py-3.5">
              <dt className="text-sm text-ink-2">Usuarios activos</dt>
              <dd className="font-display num text-2xl text-ink">{stats.activeUsers}</dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-8 panel overflow-hidden flex flex-col">
          <div className="panel-head">
            <h2 className="panel-title">Distribución de membresías</h2>
            <span className="font-mono text-xs text-muted num">{stats.totalUsers} usuarios</span>
          </div>

          <div className="p-5 flex-1 space-y-4">
            {membershipDistribution.map((membership, index) => {
              const barWidth = maxUsers > 0 ? (membership.userCount / maxUsers) * 100 : 0;
              return (
                <div key={membership.id}>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span className="text-sm font-medium text-ink truncate">{membership.nombre}</span>
                    <span className="font-mono text-xs text-muted num shrink-0">
                      {membership.userCount} ({membership.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded bg-surface-2 overflow-hidden">
                    <div
                      className={`h-full rounded transition-all duration-300 ${index === 0 ? 'bg-accent' : 'bg-ink'}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="text-sm font-medium text-ink-2">Sin membresía</span>
                <span className="font-mono text-xs text-muted num shrink-0">
                  {stats.usersWithoutMembership} ({withoutMembershipPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded bg-surface-2 overflow-hidden">
                <div
                  className="h-full rounded bg-muted transition-all duration-300"
                  style={{ width: `${withoutMembershipWidth}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line border-t border-line bg-bg">
            <div className="px-4 py-3.5">
              <p className="eyebrow">Ingresos hoy</p>
              <p className="font-display num text-2xl text-ink mt-1">{formatCurrency(stats.revenue.today)}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="eyebrow">Esta semana</p>
              <p className="font-display num text-2xl text-ink mt-1">{formatCurrency(stats.revenue.week)}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="eyebrow">Este mes</p>
              <p className="font-display num text-2xl text-ink mt-1">{formatCurrency(stats.revenue.month)}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Usuarios actualmente en el gym + Estadísticas de asistencia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <section className="lg:col-span-4 panel overflow-hidden">
          <div className="panel-head">
            <h3 className="panel-title">En el gimnasio ahora</h3>
            <Badge tone={currentlyInGym.length > 0 ? 'ok' : undefined}>{currentlyInGym.length}</Badge>
          </div>

          <div className="max-h-[260px] overflow-y-auto">
            {currentlyInGym.length === 0 ? (
              <EmptyState icon={Users} title="Nadie dentro" text="No hay usuarios en el gimnasio." />
            ) : (
              <ul className="divide-y divide-line">
                {currentlyInGym.slice(0, 5).map((person) => (
                  <li key={person.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="avatar">{initials(person.userName)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-ink truncate">{person.userName}</p>
                    </div>
                    <span className="font-mono text-xs text-muted num shrink-0">
                      {person.minutesInGym < 60
                        ? `${person.minutesInGym} min`
                        : `${Math.floor(person.minutesInGym / 60)}h ${person.minutesInGym % 60}m`}
                    </span>
                  </li>
                ))}
                {currentlyInGym.length > 5 && (
                  <li className="px-4 py-2.5 text-center text-xs text-muted num">
                    +{currentlyInGym.length - 5} más
                  </li>
                )}
              </ul>
            )}
          </div>
        </section>

        <section className="lg:col-span-8 panel overflow-hidden flex flex-col">
          <div className="panel-head">
            <h3 className="panel-title">Asistencia de hoy</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-line border-b border-line">
            <div className="px-4 py-4">
              <p className="eyebrow">Check-ins totales</p>
              <p className="font-display num text-[32px] text-ink mt-1.5">{checkinStats?.totalCheckins || 0}</p>
            </div>
            <div className="px-4 py-4">
              <p className="eyebrow">Usuarios únicos</p>
              <p className="font-display num text-[32px] text-ink mt-1.5">{checkinStats?.uniqueUsers || 0}</p>
            </div>
            <div className="px-4 py-4">
              <p className="eyebrow">Min. promedio</p>
              <p className="font-display num text-[32px] text-ink mt-1.5">{checkinStats?.avgDurationMinutes || 0}</p>
            </div>
            <div className="px-4 py-4">
              <p className="eyebrow">Ahora en gym</p>
              <p
                className={`font-display num text-[32px] mt-1.5 ${
                  currentlyInGym.length > 0 ? 'text-ok' : 'text-ink'
                }`}
              >
                {currentlyInGym.length}
              </p>
            </div>
          </div>

          <div className="p-5 flex-1">
            {checkinStats?.peakHours?.length > 0 ? (
              <>
                <p className="eyebrow mb-3">Horas más populares hoy</p>
                <div className="flex flex-wrap gap-2">
                  {checkinStats.peakHours.map((peak, idx) => (
                    <Badge
                      key={idx}
                      dot={false}
                      tone={idx === 0 ? 'accent' : undefined}
                      className="font-mono num"
                    >
                      {peak.hour} ({peak.count})
                    </Badge>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">Sin horas pico registradas hoy.</p>
            )}
          </div>
        </section>
      </div>

      {/* Tabla de usuarios recientes */}
      <section className="panel overflow-hidden">
        <div className="panel-head flex-wrap">
          <h2 className="panel-title">Usuarios</h2>
          <div className="tabs" role="tablist" aria-label="Filtrar usuarios">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                onClick={() => setFilter(opt.id)}
                className={`tab ${filter === opt.id ? 'is-active' : ''}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Membresía</th>
                <th>Estado</th>
                <th>Vencimiento</th>
                <th>Días restantes</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-muted">
                    No hay usuarios que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((userItem) => (
                  <tr key={userItem.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="avatar">
                          {initials(`${userItem.nombre || ''} ${userItem.apellidoPaterno || ''}`)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">
                            {userItem.nombre} {userItem.apellidoPaterno}
                          </p>
                          <p className="text-xs text-muted truncate">{userItem.correo}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-ink-2">
                      {userItem.membership?.nombre || <span className="text-muted">Sin membresía</span>}
                    </td>
                    <td>
                      {userItem.membership ? (
                        userItem.membership.daysRemaining > 7 ? (
                          <Badge tone="ok">Activa</Badge>
                        ) : userItem.membership.daysRemaining > 0 ? (
                          <Badge tone="warn">Por vencer</Badge>
                        ) : (
                          <Badge tone="bad">Vencida</Badge>
                        )
                      ) : (
                        <Badge>Pendiente</Badge>
                      )}
                    </td>
                    <td className="font-mono text-xs text-ink-2">
                      {userItem.membership ? formatDate(userItem.membership.endDate) : '—'}
                    </td>
                    <td>
                      {userItem.membership ? (
                        <span
                          className={`font-mono num font-medium ${
                            userItem.membership.daysRemaining > 7
                              ? 'text-ok'
                              : userItem.membership.daysRemaining > 0
                                ? 'text-warn'
                                : 'text-bad'
                          }`}
                        >
                          {userItem.membership.daysRemaining > 0
                            ? `${userItem.membership.daysRemaining} días`
                            : 'Vencida'}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredUsers.length > 0 && (
          <div className="px-4 py-3 border-t border-line bg-bg text-xs text-muted num">
            Mostrando {filteredUsers.length} de {users.length} usuarios
          </div>
        )}
      </section>
    </Page>
  );
}

export default DashboardPage;
