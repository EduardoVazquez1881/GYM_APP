import { useState, useEffect } from 'react';
import { Plus, AlertCircle, Banknote, Building, Smartphone, CreditCard, Check } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { Modal, Field, Badge, Spinner } from './ui';

export default function AddMembershipModal({ user, onClose, onAddMembership }) {
  const notification = useNotification();
  const [memberships, setMemberships] = useState([]);
  const [selectedMembership, setSelectedMembership] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [registerPayment, setRegisterPayment] = useState(false);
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

  const loadMemberships = async () => {
    try {
      const allMemberships = await window.electron.memberships.getAll();
      setMemberships(allMemberships.filter(m => m.activo));
    } catch (error) {
      console.error('Error loading memberships:', error);
      notification.error('Error al cargar las membresías');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMembership) return;

    try {
      setSubmitting(true);

      // Llamar al callback con el ID de membresía
      await onAddMembership(parseInt(selectedMembership));

      // Registrar pago si está habilitado
      if (registerPayment) {
        const membership = memberships.find(m => m.id === parseInt(selectedMembership));
        if (membership) {
          try {
            await window.electron.payments.create({
              userId: user.id,
              membershipId: parseInt(selectedMembership),
              monto: membership.precio,
              metodoPago: paymentMethod,
              notas: paymentNote || `Adición de membresía ${membership.nombre}`
            });
            notification.success(`Pago de $${membership.precio} registrado correctamente`);
          } catch (error) {
            console.error('Error creating payment:', error);
            // No bloqueamos si el pago falla
          }
        }
      }

      notification.success('Membresía añadida correctamente');
      onClose();
    } catch (error) {
      console.error('Error adding membership:', error);
      notification.error('Error al añadir membresía: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMembershipData = memberships.find(m => m.id === parseInt(selectedMembership));
  const currentMembership = user?.membership;
  const isExpired = currentMembership?.daysRemaining <= 0;
  const isExpiring = currentMembership?.daysRemaining > 0 && currentMembership?.daysRemaining <= 7;

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`${user.nombre} ${user.apellidoPaterno}`}
      title="Añadir membresía"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn btn-ghost"
          >
            Cancelar
          </button>
          {!loading && memberships.length > 0 && (
            <button
              type="submit"
              form="add-membership-form"
              disabled={!selectedMembership || submitting}
              className="btn btn-accent"
            >
              {submitting ? (
                <>
                  <Spinner size={14} />
                  Procesando...
                </>
              ) : (
                <>
                  <Plus size={15} />
                  Añadir membresía
                </>
              )}
            </button>
          )}
        </>
      }
    >
      <form id="add-membership-form" onSubmit={handleSubmit}>
        {loading ? (
          <div className="text-center py-10">
            <Spinner size={22} className="text-ink-2 mx-auto mb-3" />
            <p className="text-sm text-muted">Cargando membresías...</p>
          </div>
        ) : memberships.length === 0 ? (
          <div className="text-center py-10">
            <AlertCircle size={28} className="mx-auto mb-3 text-muted" />
            <p className="font-medium text-ink">No hay membresías disponibles</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Información actual */}
            {currentMembership && (
              <div
                className={`p-4 rounded border ${
                  isExpired
                    ? 'border-bad/40 bg-bad/10'
                    : isExpiring
                      ? 'border-warn/40 bg-warn/10'
                      : 'border-line bg-surface-2'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="eyebrow">Membresía actual</p>
                  <Badge tone={isExpired ? 'bad' : isExpiring ? 'warn' : 'ok'}>
                    {isExpired ? 'Vencida' : isExpiring ? 'Por vencer' : 'Vigente'}
                  </Badge>
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-muted">Plan</span>
                    <span className="font-medium text-ink">{currentMembership.nombre}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-muted">Días restantes</span>
                    <span
                      className={`font-medium num ${
                        isExpired ? 'text-bad' : isExpiring ? 'text-warn' : 'text-ok'
                      }`}
                    >
                      {isExpired
                        ? `Vencida hace ${Math.abs(currentMembership.daysRemaining)} días`
                        : `${currentMembership.daysRemaining} días`}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Selector de Membresía a Añadir */}
            <Field label="Selecciona una membresía para añadir" required>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {memberships.map(membership => {
                  const isSelected = selectedMembership === membership.id;
                  return (
                    <button
                      key={membership.id}
                      type="button"
                      onClick={() => setSelectedMembership(membership.id)}
                      className={`w-full px-4 py-3 rounded border transition-colors text-left flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-accent bg-accent/10'
                          : 'border-line bg-surface hover:bg-surface-2'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`font-semibold truncate ${isSelected ? 'text-accent' : 'text-ink'}`}>
                          {membership.nombre}
                        </p>
                        <p className="text-xs text-muted mt-0.5 num">
                          +{membership.duracion_dias || membership.duracion} días
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-display num text-lg text-ink">
                          ${membership.precio}
                        </span>
                        {isSelected && <Check size={16} className="text-accent" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Field>

            {/* Toggle de registro de pago */}
            <div className="p-4 rounded border border-line bg-bg">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span className="font-medium text-sm text-ink">Registrar pago</span>
                  <p className="text-xs text-muted">Agregar al historial de pagos</p>
                </div>
                <input
                  type="checkbox"
                  checked={registerPayment}
                  onChange={(e) => setRegisterPayment(e.target.checked)}
                  className="w-4 h-4 accent-accent rounded border-line cursor-pointer"
                />
              </label>

              {/* Opciones de pago */}
              {registerPayment && selectedMembershipData && (
                <div className="mt-4 pt-4 border-t border-line space-y-4">
                  <Field label="Método de pago">
                    <div className="grid grid-cols-4 gap-2">
                      {paymentMethods.map(method => {
                        const Icon = method.icon;
                        const active = paymentMethod === method.id;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() => setPaymentMethod(method.id)}
                            className={`p-2.5 rounded border text-center transition-colors ${
                              active
                                ? 'border-accent bg-accent/10 text-accent'
                                : 'border-line bg-surface text-ink-2 hover:bg-surface-2'
                            }`}
                          >
                            <Icon size={16} className="mx-auto" />
                            <span className="text-xs font-medium mt-1 block">{method.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </Field>

                  <Field label="Nota (opcional)">
                    <input
                      type="text"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="Ej: Pago parcial, promoción..."
                      className="input"
                    />
                  </Field>
                </div>
              )}
            </div>

            {/* Resumen */}
            {selectedMembershipData && (
              <div className="p-4 rounded border border-line-strong bg-surface-2/60 space-y-2 text-sm">
                <p className="eyebrow mb-2">Resumen</p>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Membresía</span>
                  <span className="font-medium text-ink">{selectedMembershipData.nombre}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted">Días a añadir</span>
                  <span className="font-medium text-ok num">
                    +{selectedMembershipData.duracion_dias || selectedMembershipData.duracion} días
                  </span>
                </div>
                {currentMembership && (
                  <div className="flex justify-between gap-4 pt-2 border-t border-line">
                    <span className="font-medium text-ink-2">Total después</span>
                    <span className="font-semibold text-ink num">
                      {currentMembership.daysRemaining + (selectedMembershipData.duracion_dias || selectedMembershipData.duracion)} días
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-line">
                  <span className="font-semibold text-ink">Costo</span>
                  <span className="font-display num text-xl text-ink">
                    ${selectedMembershipData.precio.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
