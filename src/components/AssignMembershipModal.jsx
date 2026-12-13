import { useState, useEffect } from 'react';
import { CreditCard, AlertCircle, Banknote, Smartphone, Building } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { Modal, Field, Spinner, EmptyState } from './ui';

export default function AssignMembershipModal({ user, onClose, onAssign }) {
  const notification = useNotification();
  const [memberships, setMemberships] = useState([]);
  const [selectedMembership, setSelectedMembership] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [registerPayment, setRegisterPayment] = useState(true);
  const [paymentNote, setPaymentNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const paymentMethods = [
    { id: 'efectivo', name: 'Efectivo', icon: Banknote },
    { id: 'tarjeta', name: 'Tarjeta', icon: CreditCard },
    { id: 'transferencia', name: 'Transferencia', icon: Building },
    { id: 'otro', name: 'Otro', icon: Smartphone }
  ];

  useEffect(() => {
    loadMemberships();
  }, []);

  useEffect(() => {
    if (selectedMembership && startDate) {
      calculateEndDate();
    }
  }, [selectedMembership, startDate]);

  const loadMemberships = async () => {
    try {
      const allMemberships = await window.electron.memberships.getAll();
      // Solo mostrar membresías activas
      setMemberships(allMemberships.filter(m => m.activo));
    } catch (error) {
      console.error('Error loading memberships:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateEndDate = () => {
    const membership = memberships.find(m => m.id === parseInt(selectedMembership));
    if (membership && startDate) {
      const start = new Date(startDate);
      const end = new Date(start);
      end.setDate(end.getDate() + membership.duracionDias);
      setEndDate(end.toISOString().split('T')[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMembership) return;

    try {
      setSubmitting(true);

      // Asignar membresía
      await onAssign(parseInt(selectedMembership), startDate);

      // Registrar pago si está habilitado
      if (registerPayment) {
        const membership = memberships.find(m => m.id === parseInt(selectedMembership));
        if (membership) {
          await window.electron.payments.create({
            userId: user.id,
            membershipId: parseInt(selectedMembership),
            monto: membership.precio,
            metodoPago: paymentMethod,
            notas: paymentNote || `Pago por membresía ${membership.nombre}`
          });
          notification.success(`Pago de $${membership.precio} registrado correctamente`);
        }
      }

      onClose();
    } catch (error) {
      console.error('Error assigning membership:', error);
      notification.error('Error al asignar membresía');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMembershipData = memberships.find(m => m.id === parseInt(selectedMembership));

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`${user.nombre} ${user.apellidoPaterno}`}
      title="Asignar membresía"
      size="md"
      footer={
        !loading && memberships.length > 0 ? (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn btn-ghost"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="assign-membership-form"
              disabled={!selectedMembership || submitting}
              className="btn btn-accent"
            >
              {submitting ? (
                <>
                  <Spinner size={14} />
                  Procesando…
                </>
              ) : (
                <>
                  <CreditCard size={15} />
                  Asignar
                </>
              )}
            </button>
          </>
        ) : (
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cerrar
          </button>
        )
      }
    >
      {loading ? (
        <div className="py-10 flex items-center justify-center gap-3 text-muted">
          <Spinner size={18} />
          <span className="text-sm">Cargando membresías…</span>
        </div>
      ) : memberships.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Sin membresías disponibles"
          text="Crea una membresía activa antes de asignar un plan."
        />
      ) : (
        <form id="assign-membership-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Selector de Membresía */}
          <Field label="Membresía" required>
            <select
              value={selectedMembership}
              onChange={(e) => setSelectedMembership(e.target.value)}
              required
              className="input"
            >
              <option value="">Selecciona una membresía</option>
              {memberships.map(membership => (
                <option key={membership.id} value={membership.id}>
                  {membership.nombre} - ${membership.precio} ({membership.duracionDias} días)
                </option>
              ))}
            </select>
          </Field>

          {/* Fecha de Inicio */}
          <Field label="Fecha de inicio" required>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              className="input font-mono"
            />
          </Field>

          {/* Registro de pago */}
          <div className="rounded border border-line bg-bg p-4 space-y-4">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <span className="font-medium text-sm text-ink">Registrar pago</span>
                <p className="text-xs text-muted">Agregar al historial de pagos</p>
              </div>
              <input
                type="checkbox"
                checked={registerPayment}
                onChange={(e) => setRegisterPayment(e.target.checked)}
                className="h-4 w-4 accent-accent cursor-pointer"
              />
            </label>

            {registerPayment && selectedMembershipData && (
              <div className="pt-3 border-t border-line space-y-3">
                <div>
                  <label className="field-label">Método de pago</label>
                  <div className="grid grid-cols-4 gap-2">
                    {paymentMethods.map(method => {
                      const Icon = method.icon;
                      const active = paymentMethod === method.id;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setPaymentMethod(method.id)}
                          className={`flex flex-col items-center gap-1.5 px-2 py-2.5 rounded border text-xs font-semibold transition-colors ${
                            active
                              ? 'border-line-strong bg-surface text-ink'
                              : 'border-line bg-surface/50 text-muted hover:text-ink hover:border-ink-2'
                          }`}
                        >
                          <Icon size={16} />
                          <span>{method.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Field label="Nota (opcional)">
                  <input
                    type="text"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="Ej. pago parcial, promoción…"
                    className="input"
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Resumen */}
          {selectedMembershipData && endDate && (
            <div className="rounded border border-line bg-bg p-4">
              <p className="eyebrow mb-3">Resumen</p>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Membresía</dt>
                  <dd className="font-medium text-ink">{selectedMembershipData.nombre}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Duración</dt>
                  <dd className="font-medium text-ink num">{selectedMembershipData.duracionDias} días</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Fecha de fin</dt>
                  <dd className="font-mono text-ink">
                    {new Date(endDate).toLocaleDateString('es-MX')}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 pt-2.5 mt-2.5 border-t border-line">
                  <dt className="font-semibold text-ink">Total</dt>
                  <dd className="font-display num text-2xl text-ink">
                    ${selectedMembershipData.precio.toFixed(2)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
