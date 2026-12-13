import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Dumbbell, Tag, MapPin } from 'lucide-react';
import { Page, PageHeader, StatStrip, EmptyState, Modal, Field, Spinner } from '../components/ui';
import MachineForm from '../components/MachineForm';

const statusConfig = {
  disponible: { label: 'Disponible', tone: 'ok' },
  en_uso: { label: 'En uso', tone: 'info' },
  mantenimiento: { label: 'Mantenimiento', tone: 'warn' },
  fuera_servicio: { label: 'Fuera de servicio', tone: 'bad' },
};

const statusSelectTone = {
  ok: 'bg-ok/10 text-ok border-ok/30',
  info: 'bg-info/10 text-info border-info/30',
  warn: 'bg-warn/10 text-warn border-warn/30',
  bad: 'bg-bad/10 text-bad border-bad/30',
};

const colorOptions = [
  { value: 'pink', label: 'Rosa', hex: '#c2597a' },
  { value: 'purple', label: 'Morado', hex: '#7c5cbf' },
  { value: 'orange', label: 'Naranja', hex: '#c86a2b' },
  { value: 'teal', label: 'Verde azulado', hex: '#2e857a' },
  { value: 'cyan', label: 'Cian', hex: '#2b7f9e' },
  { value: 'indigo', label: 'Índigo', hex: '#4c5fb8' },
  { value: 'gray', label: 'Gris', hex: '#7a7770' },
  { value: 'red', label: 'Rojo', hex: '#be3b31' },
  { value: 'green', label: 'Verde', hex: '#388556' },
  { value: 'blue', label: 'Azul', hex: '#3568a8' },
  { value: 'yellow', label: 'Amarillo', hex: '#b88a1e' },
];

const getCategoryColorInfo = (color) =>
  colorOptions.find((c) => c.value === color) || colorOptions[6];

export default function MachinesPage() {
  const [machines, setMachines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);
  const [error, setError] = useState(null);

  // Tabs y modales para gestionar categorías/ubicaciones
  const [activeTab, setActiveTab] = useState('machines');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingLocation, setEditingLocation] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ nombre: '', color: 'gray' });
  const [locationForm, setLocationForm] = useState({ nombre: '', descripcion: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [machinesData, categoriesData, locationsData, statsData] = await Promise.all([
        window.electron.machines.getAll(),
        window.electron.machines.getCategories(),
        window.electron.machines.getLocations(),
        window.electron.machines.getStats(),
      ]);
      setMachines(machinesData);
      setCategories(categoriesData);
      setLocations(locationsData);
      setStats(statsData);
    } catch (err) {
      console.error('Error loading machines:', err);
      setError('Error al cargar las máquinas');
    } finally {
      setLoading(false);
    }
  };

  // ========== Máquinas ==========
  const handleCreate = () => {
    setEditingMachine(null);
    setShowForm(true);
  };

  const handleEdit = (machine) => {
    setEditingMachine(machine);
    setShowForm(true);
  };

  const handleDelete = async (machine) => {
    if (window.confirm(`¿Estás seguro de eliminar "${machine.nombre}"?`)) {
      try {
        await window.electron.machines.delete(machine.id);
        loadData();
      } catch (err) {
        console.error('Error deleting machine:', err);
        setError('Error al eliminar la máquina');
      }
    }
  };

  const handleStatusChange = async (machine, newStatus) => {
    try {
      await window.electron.machines.toggleStatus(machine.id, newStatus);
      loadData();
    } catch (err) {
      console.error('Error changing status:', err);
      setError('Error al cambiar el estado');
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (editingMachine) {
        await window.electron.machines.update(editingMachine.id, formData);
      } else {
        await window.electron.machines.create(formData);
      }
      setShowForm(false);
      setEditingMachine(null);
      loadData();
    } catch (err) {
      console.error('Error saving machine:', err);
      throw err;
    }
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingMachine(null);
  };

  // ========== Categorías ==========
  const openCategoryModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({ nombre: category.nombre, color: category.color || 'gray' });
    } else {
      setEditingCategory(null);
      setCategoryForm({ nombre: '', color: 'gray' });
    }
    setShowCategoryModal(true);
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCategory(null);
    setCategoryForm({ nombre: '', color: 'gray' });
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!categoryForm.nombre.trim()) return;

    try {
      if (editingCategory) {
        await window.electron.machines.updateCategory(editingCategory.id, categoryForm);
      } else {
        await window.electron.machines.createCategory(categoryForm);
      }
      closeCategoryModal();
      loadData();
    } catch (err) {
      console.error('Error saving category:', err);
      setError('Error al guardar la categoría');
    }
  };

  const handleDeleteCategory = async (category) => {
    if (window.confirm(`¿Estás seguro de eliminar la categoría "${category.nombre}"?`)) {
      try {
        await window.electron.machines.deleteCategory(category.id);
        loadData();
      } catch (err) {
        console.error('Error deleting category:', err);
        setError('Error al eliminar la categoría');
      }
    }
  };

  // ========== Ubicaciones ==========
  const openLocationModal = (location = null) => {
    if (location) {
      setEditingLocation(location);
      setLocationForm({ nombre: location.nombre, descripcion: location.descripcion || '' });
    } else {
      setEditingLocation(null);
      setLocationForm({ nombre: '', descripcion: '' });
    }
    setShowLocationModal(true);
  };

  const closeLocationModal = () => {
    setShowLocationModal(false);
    setEditingLocation(null);
    setLocationForm({ nombre: '', descripcion: '' });
  };

  const handleLocationSubmit = async (e) => {
    e.preventDefault();
    if (!locationForm.nombre.trim()) return;

    try {
      if (editingLocation) {
        await window.electron.machines.updateLocation(editingLocation.id, locationForm);
      } else {
        await window.electron.machines.createLocation(locationForm);
      }
      closeLocationModal();
      loadData();
    } catch (err) {
      console.error('Error saving location:', err);
      setError('Error al guardar la ubicación');
    }
  };

  const handleDeleteLocation = async (location) => {
    if (window.confirm(`¿Estás seguro de eliminar la ubicación "${location.nombre}"?`)) {
      try {
        await window.electron.machines.deleteLocation(location.id);
        loadData();
      } catch (err) {
        console.error('Error deleting location:', err);
        setError('Error al eliminar la ubicación');
      }
    }
  };

  // Filtrar máquinas
  const filteredMachines = machines.filter((machine) => {
    const matchesSearch =
      machine.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (machine.marca && machine.marca.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (machine.modelo && machine.modelo.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !filterCategory || machine.categoria === filterCategory;
    const matchesStatus = !filterStatus || machine.estado === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Encontrar color de categoría
  const getCategoryHexByName = (categoryName) => {
    const cat = categories.find((c) => c.nombre === categoryName);
    return getCategoryColorInfo(cat?.color).hex;
  };

  if (loading) {
    return (
      <Page>
        <div className="flex items-center justify-center h-64 text-muted">
          <Spinner size={24} />
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        eyebrow="Gestión"
        title="Máquinas"
        description={`${machines.length} ${machines.length === 1 ? 'máquina registrada' : 'máquinas registradas'}`}
        actions={
          activeTab === 'machines' ? (
            <button onClick={handleCreate} className="btn btn-primary">
              <Plus size={15} />
              Nueva máquina
            </button>
          ) : activeTab === 'categories' ? (
            <button onClick={() => openCategoryModal()} className="btn btn-primary">
              <Plus size={15} />
              Nueva categoría
            </button>
          ) : (
            <button onClick={() => openLocationModal()} className="btn btn-primary">
              <Plus size={15} />
              Nueva ubicación
            </button>
          )
        }
      />

      {error && (
        <div className="mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded border border-bad/40 bg-bad/10 text-bad text-sm">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="icon-btn" aria-label="Cerrar">
            ×
          </button>
        </div>
      )}

      {/* Pestañas */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="tabs">
          <button
            type="button"
            onClick={() => setActiveTab('machines')}
            className={`tab inline-flex items-center gap-1.5 ${activeTab === 'machines' ? 'is-active' : ''}`}
          >
            <Dumbbell size={14} />
            Máquinas
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`tab inline-flex items-center gap-1.5 ${activeTab === 'categories' ? 'is-active' : ''}`}
          >
            <Tag size={14} />
            Categorías
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('locations')}
            className={`tab inline-flex items-center gap-1.5 ${activeTab === 'locations' ? 'is-active' : ''}`}
          >
            <MapPin size={14} />
            Ubicaciones
          </button>
        </div>
      </div>

      {/* Contenido por pestaña */}
      {activeTab === 'machines' && (
        <div className="space-y-6">
          {stats && (
            <StatStrip
              items={[
                { label: 'Total', value: stats.total || 0 },
                { label: 'Disponibles', value: stats.byStatus?.disponible || 0, tone: 'ok' },
                { label: 'Mantenimiento', value: stats.byStatus?.mantenimiento || 0, tone: 'warn' },
                {
                  label: 'Requieren mant.',
                  value: stats.needMaintenance || 0,
                  tone: stats.needMaintenance > 0 ? 'bad' : undefined,
                },
              ]}
            />
          )}

          {/* Barra de filtros */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
                <Search size={15} />
              </span>
              <input
                type="text"
                placeholder="Buscar por nombre, marca o modelo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-9"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input w-auto min-w-[190px]"
            >
              <option value="">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.nombre}>
                  {cat.nombre}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input w-auto min-w-[180px]"
            >
              <option value="">Todos los estados</option>
              {Object.entries(statusConfig).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tabla de máquinas */}
          <div className="panel overflow-hidden">
            {filteredMachines.length === 0 ? (
              <EmptyState
                icon={Dumbbell}
                title={machines.length === 0 ? 'Sin máquinas registradas' : 'Sin resultados'}
                text={
                  machines.length === 0
                    ? 'Agrega el primer equipo para llevar el inventario y mantenimiento.'
                    : 'Prueba con otro término de búsqueda o cambia los filtros.'
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Máquina</th>
                      <th>Categoría</th>
                      <th>Estado</th>
                      <th className="hidden md:table-cell">Ubicación</th>
                      <th className="hidden lg:table-cell">Próx. mant.</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMachines.map((machine) => {
                      const tone = statusConfig[machine.estado]?.tone;
                      const isOverdue =
                        machine.proximo_mantenimiento && new Date(machine.proximo_mantenimiento) <= new Date();

                      return (
                        <tr key={machine.id}>
                          <td>
                            <p className="font-medium text-ink">{machine.nombre}</p>
                            {(machine.marca || machine.modelo) && (
                              <p className="text-xs text-muted">
                                {machine.marca}
                                {machine.marca && machine.modelo ? ' · ' : ''}
                                {machine.modelo}
                              </p>
                            )}
                          </td>
                          <td>
                            <span className="badge no-dot">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: getCategoryHexByName(machine.categoria) }}
                              />
                              {machine.categoria}
                            </span>
                          </td>
                          <td>
                            <select
                              value={machine.estado}
                              onChange={(e) => handleStatusChange(machine, e.target.value)}
                              aria-label={`Estado de ${machine.nombre}`}
                              className={`h-7 px-2 text-xs font-semibold rounded border cursor-pointer outline-none ${
                                tone ? statusSelectTone[tone] : 'bg-surface-2 text-ink-2 border-line'
                              }`}
                            >
                              {Object.entries(statusConfig).map(([key, config]) => (
                                <option key={key} value={key} className="bg-surface text-ink">
                                  {config.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="hidden md:table-cell text-ink-2">
                            {machine.ubicacion || <span className="text-muted">—</span>}
                          </td>
                          <td className={`hidden lg:table-cell font-mono text-xs ${isOverdue ? 'text-bad font-semibold' : 'text-ink-2'}`}>
                            {machine.proximo_mantenimiento
                              ? new Date(machine.proximo_mantenimiento).toLocaleDateString('es-MX')
                              : '—'}
                          </td>
                          <td>
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleEdit(machine)}
                                className="icon-btn"
                                title="Editar"
                                aria-label="Editar"
                              >
                                <Edit size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(machine)}
                                className="icon-btn danger"
                                title="Eliminar"
                                aria-label="Eliminar"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="panel overflow-hidden">
          <div className="panel-head">
            <h2 className="panel-title">Categorías de máquinas</h2>
            <span className="text-xs text-muted num">{categories.length} registradas</span>
          </div>
          {categories.length === 0 ? (
            <EmptyState
              icon={Tag}
              title="Sin categorías registradas"
              text="Crea categorías para clasificar tus equipos."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Color</th>
                    <th>Máquinas</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const colorInfo = getCategoryColorInfo(cat.color);
                    return (
                      <tr key={cat.id}>
                        <td>
                          <span className="badge no-dot">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: colorInfo.hex }}
                            />
                            {cat.nombre}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded shrink-0 border border-line"
                              style={{ backgroundColor: colorInfo.hex }}
                            />
                            <span className="text-ink-2">{colorInfo.label}</span>
                          </div>
                        </td>
                        <td className="font-mono num text-ink-2">
                          {stats?.byCategory?.[cat.nombre] || 0}
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openCategoryModal(cat)}
                              className="icon-btn"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Edit size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="icon-btn danger"
                              title="Eliminar"
                              aria-label="Eliminar"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'locations' && (
        <div className="panel overflow-hidden">
          <div className="panel-head">
            <h2 className="panel-title">Ubicaciones</h2>
            <span className="text-xs text-muted num">{locations.length} registradas</span>
          </div>
          {locations.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="Sin ubicaciones registradas"
              text="Registra las áreas o pisos donde se encuentran los equipos."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Máquinas</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((loc) => (
                    <tr key={loc.id}>
                      <td className="font-medium text-ink">{loc.nombre}</td>
                      <td className="text-ink-2">
                        {loc.descripcion || <span className="text-muted">—</span>}
                      </td>
                      <td className="font-mono num text-ink-2">
                        {machines.filter((m) => m.ubicacion === loc.nombre).length}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openLocationModal(loc)}
                            className="icon-btn"
                            title="Editar"
                            aria-label="Editar"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLocation(loc)}
                            className="icon-btn danger"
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
      )}

      {/* Machine Form Modal */}
      {showForm && (
        <MachineForm
          machine={editingMachine}
          categories={categories}
          locations={locations}
          onSubmit={handleFormSubmit}
          onClose={handleFormClose}
        />
      )}

      {/* Category Modal */}
      <Modal
        open={showCategoryModal}
        onClose={closeCategoryModal}
        eyebrow="Categorías"
        title={editingCategory ? 'Editar categoría' : 'Nueva categoría'}
        size="sm"
        footer={
          <>
            <button type="button" onClick={closeCategoryModal} className="btn btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="category-form" className="btn btn-accent">
              Guardar
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleCategorySubmit} className="space-y-4">
          <Field label="Nombre" required>
            <input
              type="text"
              value={categoryForm.nombre}
              onChange={(e) => setCategoryForm({ ...categoryForm, nombre: e.target.value })}
              className="input"
              placeholder="Nombre de la categoría"
              required
            />
          </Field>

          <Field label="Color">
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((color) => {
                const selected = categoryForm.color === color.value;
                return (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setCategoryForm({ ...categoryForm, color: color.value })}
                    className={`w-8 h-8 rounded border-2 transition-opacity ${
                      selected ? 'border-line-strong opacity-100' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.label}
                    aria-label={color.label}
                  />
                );
              })}
            </div>
          </Field>
        </form>
      </Modal>

      {/* Location Modal */}
      <Modal
        open={showLocationModal}
        onClose={closeLocationModal}
        eyebrow="Ubicaciones"
        title={editingLocation ? 'Editar ubicación' : 'Nueva ubicación'}
        size="sm"
        footer={
          <>
            <button type="button" onClick={closeLocationModal} className="btn btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="location-form" className="btn btn-accent">
              Guardar
            </button>
          </>
        }
      >
        <form id="location-form" onSubmit={handleLocationSubmit} className="space-y-4">
          <Field label="Nombre" required>
            <input
              type="text"
              value={locationForm.nombre}
              onChange={(e) => setLocationForm({ ...locationForm, nombre: e.target.value })}
              className="input"
              placeholder="Nombre de la ubicación"
              required
            />
          </Field>

          <Field label="Descripción">
            <textarea
              value={locationForm.descripcion}
              onChange={(e) => setLocationForm({ ...locationForm, descripcion: e.target.value })}
              className="input resize-none"
              rows="3"
              placeholder="Descripción opcional"
            />
          </Field>
        </form>
      </Modal>
    </Page>
  );
}
