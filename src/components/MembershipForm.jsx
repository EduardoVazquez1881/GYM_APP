import { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { Modal, Field } from './ui';

export default function MembershipForm({ onClose, onSubmit, initialData = null }) {
  const [formData, setFormData] = useState(initialData || {
    nombre: '',
    descripcion: '',
    duracionDias: '',
    precio: '',
    beneficios: []
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [newBeneficio, setNewBeneficio] = useState('');

  // Validación
  const validateField = (name, value) => {
    switch (name) {
      case 'nombre':
        return !value.trim() ? 'El nombre es requerido' : '';

      case 'duracionDias':
        if (!value) return 'La duración es requerida';
        if (isNaN(value) || parseInt(value) <= 0) return 'Debe ser un número positivo';
        return '';

      case 'precio':
        if (!value) return 'El precio es requerido';
        if (isNaN(value) || parseFloat(value) < 0) return 'Debe ser un número válido';
        return '';

      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleAddBeneficio = () => {
    if (newBeneficio.trim()) {
      setFormData(prev => ({
        ...prev,
        beneficios: [...prev.beneficios, newBeneficio.trim()]
      }));
      setNewBeneficio('');
    }
  };

  const handleRemoveBeneficio = (index) => {
    setFormData(prev => ({
      ...prev,
      beneficios: prev.beneficios.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validar todos los campos
    const newErrors = {};
    ['nombre', 'duracionDias', 'precio'].forEach(key => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched({ nombre: true, duracionDias: true, precio: true });
      return;
    }

    // Convertir a números
    const dataToSubmit = {
      ...formData,
      duracionDias: parseInt(formData.duracionDias),
      precio: parseFloat(formData.precio)
    };

    onSubmit(dataToSubmit);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Membresías"
      title={initialData ? 'Editar membresía' : 'Nueva membresía'}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" form="membership-form" className="btn btn-accent">
            {initialData ? 'Actualizar membresía' : 'Crear membresía'}
          </button>
        </>
      }
    >
      <form id="membership-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Nombre de la membresía"
          required
          error={touched.nombre ? errors.nombre : ''}
        >
          <input
            type="text"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Ej. Mensualidad general"
            className={`input ${errors.nombre && touched.nombre ? 'is-invalid' : ''}`}
          />
        </Field>

        <Field label="Descripción">
          <textarea
            name="descripcion"
            value={formData.descripcion}
            onChange={handleChange}
            rows={3}
            placeholder="Detalle opcional del plan"
            className="input resize-none"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Duración (días)"
            required
            error={touched.duracionDias ? errors.duracionDias : ''}
          >
            <input
              type="number"
              name="duracionDias"
              value={formData.duracionDias}
              onChange={handleChange}
              onBlur={handleBlur}
              min="1"
              placeholder="30"
              className={`input num ${errors.duracionDias && touched.duracionDias ? 'is-invalid' : ''}`}
            />
          </Field>

          <Field
            label="Precio ($)"
            required
            error={touched.precio ? errors.precio : ''}
          >
            <input
              type="number"
              name="precio"
              value={formData.precio}
              onChange={handleChange}
              onBlur={handleBlur}
              min="0"
              step="0.01"
              placeholder="500.00"
              className={`input num ${errors.precio && touched.precio ? 'is-invalid' : ''}`}
            />
          </Field>
        </div>

        <Field label="Beneficios">
          {formData.beneficios.length > 0 && (
            <ul className="mb-3 space-y-1.5">
              {formData.beneficios.map((beneficio, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-surface-2 border border-line"
                >
                  <span className="flex items-center gap-2 text-sm text-ink min-w-0">
                    <Check size={14} className="text-ok shrink-0" />
                    <span className="truncate">{beneficio}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveBeneficio(index)}
                    className="icon-btn danger shrink-0"
                    aria-label="Eliminar beneficio"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={newBeneficio}
              onChange={(e) => setNewBeneficio(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddBeneficio();
                }
              }}
              placeholder="Agregar beneficio..."
              className="input flex-1"
            />
            <button
              type="button"
              onClick={handleAddBeneficio}
              className="btn btn-outline shrink-0"
            >
              <Plus size={15} />
              Agregar
            </button>
          </div>
        </Field>
      </form>
    </Modal>
  );
}
