import { useState, useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Modal, Field } from './ui';

export default function UserForm({ onClose, onSubmit, initialData = null }) {
  const [formData, setFormData] = useState({
    nombre: initialData?.nombre || '',
    apellidoPaterno: initialData?.apellidoPaterno || '',
    apellidoMaterno: initialData?.apellidoMaterno || '',
    telefono: initialData?.telefono || '',
    correo: initialData?.correo || '',
    telefonoEmergencia: initialData?.telefonoEmergencia || '',
    nip: initialData?.nip || ''
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [memberships, setMemberships] = useState([]);
  const [selectedMembership, setSelectedMembership] = useState(initialData?.membership?.id || '');
  const [startDate, setStartDate] = useState(
    initialData?.membership?.startDate
      ? new Date(initialData.membership.startDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
  );
  const [loadingNip, setLoadingNip] = useState(false);

  // Cargar membresías y generar NIP automático para nuevos usuarios
  useEffect(() => {
    const loadData = async () => {
      try {
        const all = await window.electron.memberships.getAll();
        setMemberships(all.filter(m => m.activo));

        // Generar NIP automático solo para nuevos usuarios
        if (!initialData) {
          await generateNewNip();
        }
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    loadData();
  }, []);

  // Función para generar nuevo NIP
  const generateNewNip = async () => {
    try {
      setLoadingNip(true);
      const nip = await window.electron.users.generateNip();
      setFormData(prev => ({ ...prev, nip }));
    } catch (error) {
      console.error('Error generating NIP:', error);
    } finally {
      setLoadingNip(false);
    }
  };

  // Validación
  const validateField = (name, value) => {
    switch (name) {
      case 'nombre':
      case 'apellidoPaterno':
        return !value?.trim() ? 'Este campo es requerido' : '';

      case 'correo': {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value?.trim()) return 'El correo es requerido';
        if (!emailRegex.test(value)) return 'Correo inválido';
        return '';
      }

      case 'telefono':
      case 'telefonoEmergencia': {
        const phoneRegex = /^\d{10}$/;
        if (name === 'telefono' && !value?.trim()) return 'El teléfono es requerido';
        if (value && !phoneRegex.test(value.replace(/\D/g, ''))) return 'Debe tener 10 dígitos';
        return '';
      }

      case 'nip':
        if (!value) return 'El NIP es requerido';
        if (!/^\d{4}$/.test(value)) return 'El NIP debe tener exactamente 4 dígitos';
        return '';

      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Validar en tiempo real si el campo ya fue tocado
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validar todos los campos
    const newErrors = {};
    Object.keys(formData).forEach(key => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched(Object.keys(formData).reduce((acc, key) => ({ ...acc, [key]: true }), {}));
      return;
    }

    // Incluir datos de membresía si se seleccionó una
    const dataToSubmit = {
      ...formData,
      membershipId: selectedMembership ? parseInt(selectedMembership) : null,
      membershipStartDate: selectedMembership ? startDate : null
    };

    try {
      await onSubmit(dataToSubmit);
      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
      const errorMessage = error.message || '';

      // Errores específicos de campos
      if (errorMessage.includes('UNIQUE constraint failed: users.correo')) {
        setErrors(prev => ({ ...prev, correo: 'Este correo electrónico ya está registrado' }));
      } else if (errorMessage.includes('UNIQUE constraint failed: users.nip')) {
        setErrors(prev => ({ ...prev, nip: 'Este NIP ya está en uso por otro usuario' }));
      } else if (errorMessage.includes('NIP ya está en uso')) {
        setErrors(prev => ({ ...prev, nip: 'Este NIP ya está en uso por otro usuario' }));
      } else if (errorMessage.includes('NIP debe tener')) {
        setErrors(prev => ({ ...prev, nip: 'El NIP debe tener exactamente 4 dígitos' }));
      } else if (errorMessage.includes('UNIQUE constraint failed: users.telefono')) {
        setErrors(prev => ({ ...prev, telefono: 'Este teléfono ya está registrado' }));
      } else if (errorMessage.includes('correo')) {
        setErrors(prev => ({ ...prev, correo: 'Error con el correo electrónico' }));
      } else if (errorMessage.includes('telefono') || errorMessage.includes('teléfono')) {
        setErrors(prev => ({ ...prev, telefono: 'Error con el teléfono' }));
      } else {
        // Error general - mostrar el mensaje del servidor o uno genérico
        const displayMessage = errorMessage || 'Ocurrió un error al guardar. Intente nuevamente.';
        setErrors(prev => ({ ...prev, submit: displayMessage }));
      }
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Usuarios"
      title={initialData ? 'Editar usuario' : 'Nuevo usuario'}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" form="user-form" className="btn btn-accent">
            {initialData ? 'Guardar cambios' : 'Crear usuario'}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Nombre */}
          <Field label="Nombre" required error={touched.nombre ? errors.nombre : ''}>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Ej. Carlos"
              className={`input ${errors.nombre && touched.nombre ? 'is-invalid' : ''}`}
            />
          </Field>

          {/* Apellido Paterno */}
          <Field
            label="Apellido paterno"
            required
            error={touched.apellidoPaterno ? errors.apellidoPaterno : ''}
          >
            <input
              type="text"
              name="apellidoPaterno"
              value={formData.apellidoPaterno}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Ej. Mendoza"
              className={`input ${errors.apellidoPaterno && touched.apellidoPaterno ? 'is-invalid' : ''}`}
            />
          </Field>

          {/* Apellido Materno */}
          <Field label="Apellido materno">
            <input
              type="text"
              name="apellidoMaterno"
              value={formData.apellidoMaterno}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Opcional"
              className="input"
            />
          </Field>

          {/* Teléfono */}
          <Field label="Teléfono" required error={touched.telefono ? errors.telefono : ''}>
            <input
              type="tel"
              name="telefono"
              value={formData.telefono}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="10 dígitos"
              className={`input font-mono ${errors.telefono && touched.telefono ? 'is-invalid' : ''}`}
            />
          </Field>

          {/* Correo */}
          <Field
            label="Correo electrónico"
            required
            error={touched.correo ? errors.correo : ''}
            className="md:col-span-2"
          >
            <input
              type="email"
              name="correo"
              value={formData.correo}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="correo@ejemplo.com"
              className={`input ${errors.correo && touched.correo ? 'is-invalid' : ''}`}
            />
          </Field>

          {/* Teléfono de Emergencia */}
          <Field
            label="Teléfono de emergencia"
            error={touched.telefonoEmergencia ? errors.telefonoEmergencia : ''}
          >
            <input
              type="tel"
              name="telefonoEmergencia"
              value={formData.telefonoEmergencia}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="10 dígitos (opcional)"
              className={`input font-mono ${errors.telefonoEmergencia && touched.telefonoEmergencia ? 'is-invalid' : ''}`}
            />
          </Field>

          {/* NIP */}
          <Field
            label="NIP de acceso"
            required
            error={touched.nip ? errors.nip : ''}
            hint="4 dígitos para check-in"
          >
            <div className="flex gap-2">
              <input
                type="text"
                name="nip"
                maxLength={4}
                inputMode="numeric"
                value={formData.nip}
                onChange={(e) => {
                  // Solo permitir dígitos
                  const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setFormData(prev => ({ ...prev, nip: value }));
                  if (touched.nip) {
                    setErrors(prev => ({ ...prev, nip: validateField('nip', value) }));
                  }
                }}
                onBlur={handleBlur}
                placeholder="0000"
                className={`input font-mono text-base font-semibold tracking-[0.25em] ${errors.nip && touched.nip ? 'is-invalid' : ''}`}
              />
              <button
                type="button"
                onClick={generateNewNip}
                disabled={loadingNip}
                className="btn btn-outline px-3 shrink-0"
                title="Generar nuevo NIP"
                aria-label="Generar nuevo NIP"
              >
                <RefreshCw size={15} className={loadingNip ? 'animate-spin' : ''} />
              </button>
            </div>
          </Field>
        </div>

        {/* Membresía (Opcional) */}
        <div className="pt-5 border-t border-line">
          <p className="eyebrow mb-3">Membresía (opcional)</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Plan">
              <select
                value={selectedMembership}
                onChange={(e) => setSelectedMembership(e.target.value)}
                className="input"
              >
                <option value="">Sin membresía</option>
                {memberships.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.nombre} - ${m.precio} ({m.duracion_dias} días)
                  </option>
                ))}
              </select>
            </Field>

            {selectedMembership && (
              <Field label="Fecha de inicio">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input font-mono"
                />
              </Field>
            )}
          </div>
        </div>

        {/* Mensaje de error general */}
        {errors.submit && (
          <div className="flex items-start gap-2.5 p-3 rounded border border-bad/40 bg-bad/10 text-sm">
            <AlertCircle size={16} className="text-bad shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-bad">Error al guardar</p>
              <p className="text-ink-2 mt-0.5">{errors.submit}</p>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
