import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { useConfirmModal } from '../components/ConfirmModal';
import {
  UserPlus,
  Edit2,
  Trash2,
  Shield,
  ShieldOff,
  Eye,
  EyeOff,
  Save,
  Users
} from 'lucide-react';
import {
  Page,
  PageHeader,
  StatStrip,
  Badge,
  EmptyState,
  Modal,
  Field,
  Spinner,
  initials
} from '../components/ui';

function AdminsPage() {
  const { user } = useAuth();
  const notification = useNotification();
  const { confirm, ConfirmModal } = useConfirmModal();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    nombre: '',
    rol: 'admin'
  });
  const [error, setError] = useState('');

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const data = await window.electron.admins.getAll();
      setAdmins(data);
    } catch (error) {
      console.error('Error loading admins:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (admin = null) => {
    if (admin) {
      setEditingAdmin(admin);
      setFormData({
        username: admin.username,
        password: '',
        nombre: admin.nombre,
        rol: admin.rol
      });
    } else {
      setEditingAdmin(null);
      setFormData({
        username: '',
        password: '',
        nombre: '',
        rol: 'admin'
      });
    }
    setError('');
    setShowPassword(false);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAdmin(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.username.trim()) {
      setError('El nombre de usuario es requerido');
      return;
    }

    if (!editingAdmin && !formData.password.trim()) {
      setError('La contraseña es requerida para nuevos usuarios');
      return;
    }

    try {
      if (editingAdmin) {
        const updateData = {
          nombre: formData.nombre,
          rol: formData.rol
        };
        if (formData.password.trim()) {
          updateData.password = formData.password;
        }
        await window.electron.admins.update(editingAdmin.id, updateData);
        notification.success('Usuario actualizado correctamente');
      } else {
        await window.electron.admins.create(formData);
        notification.success('Usuario creado correctamente');
      }
      handleCloseModal();
      loadAdmins();
    } catch (error) {
      setError(error.message || 'Error al guardar el usuario');
      notification.error(error.message || 'Error al guardar el usuario');
    }
  };

  const handleDelete = async (admin) => {
    if (admin.id === user.id) {
      notification.warning('No puedes eliminar tu propia cuenta');
      return;
    }

    const confirmed = await confirm({
      title: '¿Eliminar usuario?',
      message: `¿Estás seguro de eliminar a ${admin.nombre || admin.username}? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      type: 'danger'
    });

    if (confirmed) {
      try {
        await window.electron.admins.delete(admin.id);
        notification.success('Usuario eliminado correctamente');
        loadAdmins();
      } catch (error) {
        notification.error(error.message || 'Error al eliminar el usuario');
      }
    }
  };

  const handleToggleActive = async (admin) => {
    if (admin.id === user.id) {
      notification.warning('No puedes desactivar tu propia cuenta');
      return;
    }

    const action = admin.activo ? 'desactivar' : 'activar';
    const confirmed = await confirm({
      title: `¿${admin.activo ? 'Desactivar' : 'Activar'} usuario?`,
      message: `¿Estás seguro de ${action} a ${admin.nombre || admin.username}?`,
      confirmText: admin.activo ? 'Desactivar' : 'Activar',
      type: admin.activo ? 'warning' : 'info'
    });

    if (confirmed) {
      try {
        await window.electron.admins.toggleActive(admin.id);
        notification.success(`Usuario ${action}do correctamente`);
        loadAdmins();
      } catch (error) {
        notification.error(error.message || 'Error al cambiar el estado');
      }
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const activeCount = admins.filter(a => a.activo).length;
  const adminRoleCount = admins.filter(a => a.rol === 'admin').length;
  const recepcionRoleCount = admins.filter(a => a.rol === 'recepcion').length;

  return (
    <Page>
      <PageHeader
        eyebrow="Sistema"
        title="Usuarios del sistema"
        description={`${admins.length} ${admins.length === 1 ? 'cuenta registrada' : 'cuentas registradas'} · ${activeCount} ${activeCount === 1 ? 'activa' : 'activas'}`}
        actions={
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="btn btn-primary"
          >
            <UserPlus size={15} />
            Nuevo usuario
          </button>
        }
      />

      <StatStrip
        className="mb-6"
        items={[
          { label: 'Total cuentas', value: admins.length },
          { label: 'Activas', value: activeCount, tone: activeCount > 0 ? 'ok' : undefined },
          { label: 'Administradores', value: adminRoleCount },
          { label: 'Recepción', value: recepcionRoleCount },
        ]}
      />

      {/* Tabla */}
      <div className="panel overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Spinner size={24} className="text-ink-2 mb-3" />
            <p className="text-sm text-muted">Cargando usuarios...</p>
          </div>
        ) : admins.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No hay usuarios registrados"
            text="Crea una cuenta para acceder al sistema."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Nombre</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin.id} className={!admin.activo ? 'opacity-55' : ''}>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="avatar">
                          {initials(admin.nombre || admin.username)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{admin.username}</p>
                          {admin.id === user.id && (
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                              Tú
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-ink-2">
                      {admin.nombre || '—'}
                    </td>
                    <td className="whitespace-nowrap">
                      <Badge tone={admin.rol === 'admin' ? 'accent' : 'info'} dot={false}>
                        {admin.rol === 'admin'
                          ? 'Administrador'
                          : admin.rol === 'recepcion'
                            ? 'Recepción'
                            : admin.rol}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap">
                      <Badge tone={admin.activo ? 'ok' : 'bad'}>
                        {admin.activo ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs text-muted">
                      {formatDate(admin.lastLogin)}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(admin)}
                          className="icon-btn"
                          title="Editar"
                          aria-label="Editar"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(admin)}
                          disabled={admin.id === user.id}
                          className={`icon-btn ${admin.id === user.id ? 'opacity-40 cursor-not-allowed' : ''}`}
                          title={admin.activo ? 'Desactivar' : 'Activar'}
                          aria-label={admin.activo ? 'Desactivar' : 'Activar'}
                        >
                          {admin.activo ? <ShieldOff size={15} /> : <Shield size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(admin)}
                          disabled={admin.id === user.id}
                          className={`icon-btn danger ${admin.id === user.id ? 'opacity-40 cursor-not-allowed' : ''}`}
                          title="Eliminar"
                          aria-label="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal crear / editar */}
      <Modal
        open={showModal}
        onClose={handleCloseModal}
        eyebrow="Sistema"
        title={editingAdmin ? 'Editar usuario' : 'Nuevo usuario'}
        size="sm"
        footer={
          <>
            <button type="button" onClick={handleCloseModal} className="btn btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="admin-form" className="btn btn-accent">
              <Save size={15} />
              {editingAdmin ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </>
        }
      >
        <form id="admin-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nombre de usuario" required>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              disabled={!!editingAdmin}
              className="input"
              placeholder="usuario123"
            />
          </Field>

          <Field label="Nombre completo">
            <input
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              className="input"
              placeholder="Juan Pérez"
            />
          </Field>

          <Field
            label="Contraseña"
            required={!editingAdmin}
            hint={editingAdmin ? 'Dejar vacío para no cambiar la contraseña.' : undefined}
          >
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input pr-10"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="icon-btn absolute right-1 top-1"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          <Field label="Rol">
            <select
              value={formData.rol}
              onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
              className="input"
            >
              <option value="admin">Administrador</option>
              <option value="recepcion">Recepción</option>
            </select>
          </Field>

          {error && (
            <div className="px-3 py-2.5 rounded border border-bad/40 bg-bad/10 text-bad text-sm">
              {error}
            </div>
          )}
        </form>
      </Modal>

      {/* Modal de confirmación */}
      <ConfirmModal />
    </Page>
  );
}

export default AdminsPage;
