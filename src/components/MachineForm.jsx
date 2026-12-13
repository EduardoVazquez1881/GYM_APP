import { useState, useEffect } from 'react';
import { Save, Plus, AlertCircle } from 'lucide-react';
import { Modal, Field } from './ui';

const statusOptions = [
  { value: 'disponible', label: 'Disponible' },
  { value: 'en_uso', label: 'En uso' },
  { value: 'mantenimiento', label: 'En mantenimiento' },
  { value: 'fuera_servicio', label: 'Fuera de servicio' },
];

export default function MachineForm({ machine, categories, locations, onSubmit, onClose, onAddCategory, onAddLocation }) {
  const [formData, setFormData] = useState({
    nombre: '',
    categoria: '',
    marca: '',
    modelo: '',
    numero_serie: '',
    ubicacion: '',
    estado: 'disponible',
    fecha_compra: '',
    ultimo_mantenimiento: '',
    proximo_mantenimiento: '',
    notas: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (machine) {
      setFormData({
        nombre: machine.nombre || '',
        categoria: machine.categoria || '',
        marca: machine.marca || '',
        modelo: machine.modelo || '',
        numero_serie: machine.numero_serie || '',
        ubicacion: machine.ubicacion || '',
        estado: machine.estado || 'disponible',
        fecha_compra: machine.fecha_compra || '',
        ultimo_mantenimiento: machine.ultimo_mantenimiento || '',
        proximo_mantenimiento: machine.proximo_mantenimiento || '',
        notas: machine.notas || '',
      });
    } else if (categories && categories.length > 0) {
      setFormData((prev) => ({ ...prev, categoria: categories[0].nombre }));
    }
  }, [machine, categories]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    }
    if (!formData.categoria) {
      newErrors.categoria = 'La categoría es requerida';
    }
    setTouched((prev) => ({ ...prev, nombre: true, categoria: true }));
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (err) {
      console.error('Error submitting form:', err);
      setErrors({ submit: 'Error al guardar la máquina' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={onClose}
      eyebrow="Máquinas"
      title={machine ? 'Editar máquina' : 'Nueva máquina'}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" form="machine-form" disabled={submitting} className="btn btn-accent">
            <Save size={15} />
            {submitting ? 'Guardando...' : machine ? 'Guardar cambios' : 'Crear máquina'}
          </button>
        </>
      }
    >
      <form id="machine-form" onSubmit={handleSubmit} className="space-y-4">
        {errors.submit && (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded border border-bad/40 bg-bad/10 text-bad text-sm">
            <AlertCircle size={15} className="shrink-0" />
            <span>{errors.submit}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Nombre"
            required
            error={touched.nombre ? errors.nombre : null}
            className="md:col-span-2"
          >
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              onBlur={handleBlur}
              className={`input ${errors.nombre && touched.nombre ? 'is-invalid' : ''}`}
              placeholder="Nombre del equipo"
            />
          </Field>

          <Field
            label="Categoría"
            required
            error={touched.categoria ? errors.categoria : null}
          >
            <div className="flex items-center gap-2">
              <select
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`input ${errors.categoria && touched.categoria ? 'is-invalid' : ''}`}
              >
                <option value="">Seleccionar...</option>
                {categories &&
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.nombre}>
                      {cat.nombre}
                    </option>
                  ))}
              </select>
              {onAddCategory && (
                <button
                  type="button"
                  onClick={onAddCategory}
                  className="btn btn-outline btn-sm shrink-0"
                  title="Crear nueva categoría"
                >
                  <Plus size={14} />
                  Nueva
                </button>
              )}
            </div>
          </Field>

          <Field label="Estado">
            <select
              name="estado"
              value={formData.estado}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Marca">
            <input
              type="text"
              name="marca"
              value={formData.marca}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
              placeholder="Ej. Life Fitness"
            />
          </Field>

          <Field label="Modelo">
            <input
              type="text"
              name="modelo"
              value={formData.modelo}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
              placeholder="Ej. Integrity+"
            />
          </Field>

          <Field label="Número de serie">
            <input
              type="text"
              name="numero_serie"
              value={formData.numero_serie}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input font-mono"
              placeholder="Opcional"
            />
          </Field>

          <Field label="Ubicación">
            <div className="flex items-center gap-2">
              <select
                name="ubicacion"
                value={formData.ubicacion}
                onChange={handleChange}
                onBlur={handleBlur}
                className="input"
              >
                <option value="">Sin asignar</option>
                {locations &&
                  locations.map((loc) => (
                    <option key={loc.id} value={loc.nombre}>
                      {loc.nombre}
                    </option>
                  ))}
              </select>
              {onAddLocation && (
                <button
                  type="button"
                  onClick={onAddLocation}
                  className="btn btn-outline btn-sm shrink-0"
                  title="Crear nueva ubicación"
                >
                  <Plus size={14} />
                  Nueva
                </button>
              )}
            </div>
          </Field>

          <Field label="Fecha de compra">
            <input
              type="date"
              name="fecha_compra"
              value={formData.fecha_compra}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
            />
          </Field>

          <Field label="Último mantenimiento">
            <input
              type="date"
              name="ultimo_mantenimiento"
              value={formData.ultimo_mantenimiento}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
            />
          </Field>

          <Field label="Próximo mantenimiento">
            <input
              type="date"
              name="proximo_mantenimiento"
              value={formData.proximo_mantenimiento}
              onChange={handleChange}
              onBlur={handleBlur}
              className="input"
            />
          </Field>

          <Field label="Notas" className="md:col-span-2">
            <textarea
              name="notas"
              value={formData.notas}
              onChange={handleChange}
              onBlur={handleBlur}
              rows="3"
              className="input resize-none"
              placeholder="Observaciones sobre el equipo"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
