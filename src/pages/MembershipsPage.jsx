import { useState, useEffect } from 'react';
import { Plus, Search, CreditCard, LayoutGrid, List } from 'lucide-react';
import MembershipForm from '../components/MembershipForm';
import MembershipCard from '../components/MembershipCard';
import MembershipTable from '../components/MembershipTable';
import { useNotification } from '../context/NotificationContext';
import { useConfirmModal } from '../components/ConfirmModal';
import { Page, PageHeader, StatStrip, EmptyState, Spinner } from '../components/ui';

export default function MembershipsPage() {
  const [memberships, setMemberships] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMembership, setEditingMembership] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [loading, setLoading] = useState(true);
  const notification = useNotification();
  const { confirm, ConfirmModal } = useConfirmModal();

  // Cargar membresías al montar el componente
  useEffect(() => {
    loadMemberships();
  }, []);

  const loadMemberships = async () => {
    try {
      setLoading(true);
      const allMemberships = await window.electron.memberships.getAll();
      setMemberships(allMemberships);
    } catch (error) {
      console.error('Error loading memberships:', error);
      notification.error('Error al cargar las membresías');
      setMemberships([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  // Agregar nueva membresía
  const handleAddMembership = async (membershipData) => {
    try {
      const newMembership = await window.electron.memberships.create(membershipData);
      setMemberships(prev => [newMembership, ...prev]);
      notification.success(`Membresía "${membershipData.nombre}" creada correctamente`);
    } catch (error) {
      console.error('Error creating membership:', error);
      notification.error('Error al crear la membresía');
    }
  };

  // Editar membresía
  const handleEditMembership = async (membershipData) => {
    try {
      const updatedMembership = await window.electron.memberships.update(editingMembership.id, membershipData);
      setMemberships(prev => prev.map(membership =>
        membership.id === editingMembership.id ? updatedMembership : membership
      ));
      setEditingMembership(null);
      notification.success('Membresía actualizada correctamente');
    } catch (error) {
      console.error('Error updating membership:', error);
      notification.error('Error al actualizar la membresía');
    }
  };

  // Activar/Desactivar membresía
  const handleToggleActive = async (membershipToToggle) => {
    const action = membershipToToggle.activo ? 'desactivar' : 'activar';
    const confirmed = await confirm({
      title: `¿${membershipToToggle.activo ? 'Desactivar' : 'Activar'} membresía?`,
      message: `¿Estás seguro de ${action} la membresía "${membershipToToggle.nombre}"?`,
      confirmText: membershipToToggle.activo ? 'Desactivar' : 'Activar',
      type: membershipToToggle.activo ? 'warning' : 'info'
    });

    if (confirmed) {
      try {
        const updatedMembership = await window.electron.memberships.toggleActive(membershipToToggle.id);
        setMemberships(prev => prev.map(membership =>
          membership.id === membershipToToggle.id ? updatedMembership : membership
        ));
        notification.success(`Membresía ${action}da correctamente`);
      } catch (error) {
        console.error('Error toggling membership active status:', error);
        notification.error(`Error al ${action} la membresía`);
      }
    }
  };

  // Abrir formulario para editar
  const openEditForm = (membership) => {
    setEditingMembership(membership);
    setShowForm(true);
  };

  // Cerrar formulario
  const closeForm = () => {
    setShowForm(false);
    setEditingMembership(null);
  };

  // Filtrar membresías por búsqueda
  const filteredMemberships = memberships.filter(membership => {
    const searchLower = searchTerm.toLowerCase();
    return (
      membership.nombre.toLowerCase().includes(searchLower) ||
      membership.descripcion?.toLowerCase().includes(searchLower)
    );
  });

  const activeCount = memberships.filter(m => m.activo).length;
  const inactiveCount = memberships.length - activeCount;
  const avgPrice = memberships.length > 0
    ? memberships.reduce((sum, m) => sum + (Number(m.precio) || 0), 0) / memberships.length
    : 0;

  if (loading) {
    return (
      <Page className="flex items-center justify-center py-24">
        <div className="text-center">
          <Spinner size={24} className="text-ink-2 mx-auto mb-3" />
          <p className="text-sm text-muted">Cargando membresías...</p>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Gestión"
        title="Membresías"
        description={`${memberships.length} ${memberships.length === 1 ? 'paquete disponible' : 'paquetes disponibles'} · ${activeCount} ${activeCount === 1 ? 'activo' : 'activos'}`}
        actions={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            <Plus size={15} />
            Nueva membresía
          </button>
        }
      />

      <StatStrip
        className="mb-6"
        items={[
          { label: 'Total planes', value: memberships.length },
          { label: 'Activos', value: activeCount, tone: activeCount > 0 ? 'ok' : undefined },
          { label: 'Inactivos', value: inactiveCount, tone: inactiveCount > 0 ? 'warn' : undefined },
          { label: 'Precio promedio', value: memberships.length > 0 ? `$${avgPrice.toFixed(0)}` : '—' },
        ]}
      />

      {/* Barra de búsqueda y controles */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <span className="absolute inset-y-0 left-3 flex items-center text-muted pointer-events-none">
            <Search size={15} />
          </span>
          <input
            type="text"
            placeholder="Buscar membresías..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-9"
          />
        </div>

        <div className="tabs" role="tablist" aria-label="Modo de vista">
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

      {/* Vista de membresías */}
      {filteredMemberships.length > 0 ? (
        viewMode === 'table' ? (
          <MembershipTable
            memberships={filteredMemberships}
            onEdit={openEditForm}
            onToggleActive={handleToggleActive}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMemberships.map(membership => (
              <MembershipCard
                key={membership.id}
                membership={membership}
                onEdit={openEditForm}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        )
      ) : (
        <div className="panel">
          <EmptyState
            icon={searchTerm ? Search : CreditCard}
            title={searchTerm ? 'No se encontraron membresías' : 'No hay membresías registradas'}
            text={
              searchTerm
                ? 'Intenta con otros términos de búsqueda.'
                : 'Comienza creando tu primer paquete de membresía.'
            }
            action={
              !searchTerm ? (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary"
                >
                  <Plus size={15} />
                  Crear primera membresía
                </button>
              ) : null
            }
          />
        </div>
      )}

      {/* Modal del formulario */}
      {showForm && (
        <MembershipForm
          onClose={closeForm}
          onSubmit={editingMembership ? handleEditMembership : handleAddMembership}
          initialData={editingMembership}
        />
      )}

      {/* Modal de confirmación */}
      <ConfirmModal />
    </Page>
  );
}
