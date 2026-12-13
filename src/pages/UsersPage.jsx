import { useState, useEffect } from 'react';
import { Plus, Search, Users as UsersIcon, LayoutGrid, List } from 'lucide-react';
import UserForm from '../components/UserForm';
import UserCard from '../components/UserCard';
import UserTable from '../components/UserTable';
import AssignMembershipModal from '../components/AssignMembershipModal';
import AddMembershipModal from '../components/AddMembershipModal';
import { useNotification } from '../context/NotificationContext';
import { useConfirmModal } from '../components/ConfirmModal';
import { Page, PageHeader, StatStrip, EmptyState, Spinner } from '../components/ui';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' o 'grid'
  const [loading, setLoading] = useState(true);
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [showAddMembershipModal, setShowAddMembershipModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const notification = useNotification();
  const { confirm, ConfirmModal } = useConfirmModal();

  // Cargar usuarios al montar el componente
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const allUsers = await window.electron.users.getAll();
      setUsers(allUsers);
    } catch (error) {
      console.error('Error loading users:', error);
      notification.error('Error al cargar los usuarios');
      setUsers([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  // Agregar nuevo usuario
  const handleAddUser = async (userData) => {
    try {
      const newUser = await window.electron.users.create(userData);
      setUsers(prev => [newUser, ...prev]);
      notification.success(`Usuario ${userData.nombre} creado correctamente (NIP: ${newUser.nip})`);
    } catch (error) {
      console.error('Error creating user:', error);
      const errorMsg = error.message || '';

      // Mostrar mensaje específico según el error
      if (errorMsg.includes('UNIQUE constraint failed: users.correo')) {
        notification.error('El correo electrónico ya está registrado');
      } else if (errorMsg.includes('UNIQUE constraint failed: users.nip') || errorMsg.includes('NIP ya está en uso')) {
        notification.error('El NIP ya está en uso por otro usuario');
      } else if (errorMsg.includes('UNIQUE constraint failed: users.telefono')) {
        notification.error('El teléfono ya está registrado');
      } else {
        notification.error(errorMsg || 'Error al crear el usuario');
      }
      throw error;
    }
  };

  // Editar usuario
  const handleEditUser = async (userData) => {
    try {
      const updatedUser = await window.electron.users.update(editingUser.id, userData);
      setUsers(prev => prev.map(user =>
        user.id === editingUser.id ? updatedUser : user
      ));
      setEditingUser(null);
      notification.success('Usuario actualizado correctamente');
    } catch (error) {
      console.error('Error updating user:', error);
      const errorMsg = error.message || '';

      // Mostrar mensaje específico según el error
      if (errorMsg.includes('UNIQUE constraint failed: users.correo')) {
        notification.error('El correo electrónico ya está registrado por otro usuario');
      } else if (errorMsg.includes('UNIQUE constraint failed: users.nip') || errorMsg.includes('NIP ya está en uso')) {
        notification.error('El NIP ya está en uso por otro usuario');
      } else if (errorMsg.includes('UNIQUE constraint failed: users.telefono')) {
        notification.error('El teléfono ya está registrado por otro usuario');
      } else {
        notification.error(errorMsg || 'Error al actualizar el usuario');
      }
      throw error;
    }
  };

  // Activar/Desactivar usuario
  const handleToggleActive = async (userToToggle) => {
    const action = userToToggle.activo ? 'desactivar' : 'activar';
    const confirmed = await confirm({
      title: `¿${userToToggle.activo ? 'Desactivar' : 'Activar'} usuario?`,
      message: `¿Estás seguro de ${action} a ${userToToggle.nombre} ${userToToggle.apellidoPaterno}?`,
      confirmText: userToToggle.activo ? 'Desactivar' : 'Activar',
      type: userToToggle.activo ? 'warning' : 'info'
    });

    if (confirmed) {
      try {
        const updatedUser = await window.electron.users.toggleActive(userToToggle.id);
        setUsers(prev => prev.map(user =>
          user.id === userToToggle.id ? updatedUser : user
        ));
        notification.success(`Usuario ${action}do correctamente`);
      } catch (error) {
        console.error('Error toggling user active status:', error);
        notification.error(`Error al ${action} el usuario`);
      }
    }
  };

  // Abrir formulario para editar
  const openEditForm = (user) => {
    setEditingUser(user);
    setShowForm(true);
  };

  // Abrir modal de asignación de membresía
  const openMembershipModal = (user) => {
    setSelectedUser(user);
    setShowMembershipModal(true);
  };

  // Asignar membresía
  const handleAssignMembership = async (membershipId, startDate) => {
    try {
      const updatedUser = await window.electron.users.assignMembership(
        selectedUser.id,
        membershipId,
        startDate
      );
      setUsers(prev => prev.map(user =>
        user.id === selectedUser.id ? updatedUser : user
      ));
      setShowMembershipModal(false);
      setSelectedUser(null);
      notification.success('Membresía asignada correctamente');
    } catch (error) {
      console.error('Error assigning membership:', error);
      notification.error('Error al asignar la membresía');
    }
  };

  // Abrir modal para añadir membresía
  const handleRenewMembership = (userToRenew) => {
    setSelectedUser(userToRenew);
    setShowAddMembershipModal(true);
  };

  // Procesar adición de membresía
  const handleAddMembership = async (membershipId) => {
    try {
      // Determinar la fecha de inicio para la suma
      // Si la membresía actual está vencida, inicia hoy
      // Si está activa, inicia cuando termina la actual
      const currentMembership = selectedUser?.membership;
      let startDateForAddition = new Date().toISOString().split('T')[0];

      if (currentMembership?.endDate) {
        const endDate = new Date(currentMembership.endDate);
        const today = new Date();

        // Si la membresía todavía no ha vencido, la nueva empieza cuando termina la actual
        if (endDate > today) {
          startDateForAddition = endDate.toISOString().split('T')[0];
        }
      }

      const updatedUser = await window.electron.users.assignMembership(
        selectedUser.id,
        membershipId,
        startDateForAddition
      );
      setUsers(prev => prev.map(user =>
        user.id === selectedUser.id ? updatedUser : user
      ));
      setShowAddMembershipModal(false);
      setSelectedUser(null);
      notification.success('Membresía añadida correctamente');
    } catch (error) {
      console.error('Error adding membership:', error);
      notification.error('Error al añadir membresía: ' + error.message);
    }
  };

  // Cerrar formulario
  const closeForm = () => {
    setShowForm(false);
    setEditingUser(null);
  };

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterMembership, setFilterMembership] = useState('all');
  const [memberships, setMemberships] = useState([]);

  // Cargar membresías para el filtro
  useEffect(() => {
    const loadMemberships = async () => {
      try {
        const all = await window.electron.memberships.getAll();
        setMemberships(all);
      } catch (error) {
        console.error('Error loading memberships:', error);
      }
    };
    loadMemberships();
  }, []);

  // Filtrar usuarios
  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (
      user.nombre.toLowerCase().includes(searchLower) ||
      user.apellidoPaterno.toLowerCase().includes(searchLower) ||
      user.apellidoMaterno?.toLowerCase().includes(searchLower) ||
      user.correo.toLowerCase().includes(searchLower) ||
      user.telefono.includes(searchTerm)
    );

    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;

    const matchesMembership = filterMembership === 'all' ||
      (filterMembership === 'none' && !user.membership) ||
      (user.membership && user.membership.id === parseInt(filterMembership));

    return matchesSearch && matchesStatus && matchesMembership;
  });

  const activeCount = users.filter(u => u.status === 'active').length;
  const expiringSoonCount = users.filter(
    u => u.membership && u.membership.daysRemaining > 0 && u.membership.daysRemaining <= 7
  ).length;
  const expiredCount = users.filter(u => u.status === 'expired').length;
  const hasFilters = Boolean(searchTerm || filterStatus !== 'all' || filterMembership !== 'all');

  if (loading) {
    return (
      <Page>
        <PageHeader eyebrow="Gestión" title="Usuarios" />
        <div className="panel py-16 flex items-center justify-center gap-3 text-muted">
          <Spinner size={18} />
          <span className="text-sm">Cargando usuarios…</span>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Gestión"
        title="Usuarios"
        description={`${users.length} ${users.length === 1 ? 'registrado' : 'registrados'} · ${activeCount} con membresía vigente`}
        actions={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            <Plus size={15} />
            Nuevo usuario
          </button>
        }
      />

      <StatStrip
        className="mb-6"
        items={[
          { label: 'Registrados', value: users.length },
          { label: 'Activos', value: activeCount, tone: activeCount > 0 ? 'ok' : undefined },
          { label: 'Por vencer', value: expiringSoonCount, tone: expiringSoonCount > 0 ? 'warn' : undefined, hint: '≤ 7 días' },
          { label: 'Vencidos', value: expiredCount, tone: expiredCount > 0 ? 'bad' : undefined },
        ]}
      />

      {/* Barra de búsqueda y controles */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted">
            <Search size={15} />
          </span>
          <input
            type="text"
            placeholder="Buscar por nombre, correo o teléfono…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-9"
          />
        </div>

        {/* Filtro de estado */}
        <div className="tabs" role="tablist" aria-label="Filtrar por estado">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'active', label: 'Activos' },
            { id: 'expired', label: 'Vencidos' },
            { id: 'pending', label: 'Pendientes' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className={`tab ${filterStatus === tab.id ? 'is-active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filtro de membresía */}
        <select
          value={filterMembership}
          onChange={(e) => setFilterMembership(e.target.value)}
          className="input w-auto min-w-[180px]"
          aria-label="Filtrar por membresía"
        >
          <option value="all">Todas las membresías</option>
          {memberships.map(m => (
            <option key={m.id} value={m.id}>{m.nombre}</option>
          ))}
          <option value="none">Sin membresía</option>
        </select>

        {/* Toggle de vista */}
        <div className="tabs ml-auto" role="tablist" aria-label="Modo de vista">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`tab inline-flex items-center gap-1.5 ${viewMode === 'table' ? 'is-active' : ''}`}
          >
            <List size={14} />
            <span className="hidden sm:inline">Tabla</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`tab inline-flex items-center gap-1.5 ${viewMode === 'grid' ? 'is-active' : ''}`}
          >
            <LayoutGrid size={14} />
            <span className="hidden sm:inline">Tarjetas</span>
          </button>
        </div>
      </div>

      {/* Vista de usuarios */}
      {filteredUsers.length > 0 ? (
        viewMode === 'table' ? (
          <UserTable
            users={filteredUsers}
            onEdit={openEditForm}
            onToggleActive={handleToggleActive}
            onRenewMembership={handleRenewMembership}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredUsers.map(user => (
              <UserCard
                key={user.id}
                user={user}
                onEdit={openEditForm}
                onToggleActive={handleToggleActive}
                onAssignMembership={openMembershipModal}
                onRenewMembership={handleRenewMembership}
              />
            ))}
          </div>
        )
      ) : (
        <div className="panel">
          <EmptyState
            icon={hasFilters ? Search : UsersIcon}
            title={hasFilters ? 'Sin resultados' : 'Sin usuarios registrados'}
            text={
              hasFilters
                ? 'Prueba con otro término o ajusta los filtros.'
                : 'Agrega el primer miembro para comenzar.'
            }
            action={
              !hasFilters ? (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary"
                >
                  <Plus size={15} />
                  Agregar usuario
                </button>
              ) : null
            }
          />
        </div>
      )}

      {/* Modal del formulario */}
      {showForm && (
        <UserForm
          onClose={closeForm}
          onSubmit={editingUser ? handleEditUser : handleAddUser}
          initialData={editingUser}
        />
      )}

      {/* Modal de asignación de membresía */}
      {showMembershipModal && selectedUser && (
        <AssignMembershipModal
          user={selectedUser}
          onClose={() => {
            setShowMembershipModal(false);
            setSelectedUser(null);
          }}
          onAssign={handleAssignMembership}
        />
      )}

      {/* Modal de adición de membresía */}
      {showAddMembershipModal && selectedUser && (
        <AddMembershipModal
          user={selectedUser}
          onClose={() => {
            setShowAddMembershipModal(false);
            setSelectedUser(null);
          }}
          onAddMembership={handleAddMembership}
        />
      )}

      {/* Modal de confirmación */}
      <ConfirmModal />
    </Page>
  );
}
