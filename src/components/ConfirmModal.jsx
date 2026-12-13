import { useState } from 'react';

/**
 * Hook para usar el modal de confirmación
 * @returns {Object} { confirm, ConfirmModal }
 */
export function useConfirmModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState({});
  const [resolveRef, setResolveRef] = useState(null);

  const confirm = ({
    title = '¿Continuar?',
    message = 'Esta acción no se puede deshacer.',
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    type = 'warning', // warning, danger, info
    icon = null
  }) => {
    return new Promise((resolve) => {
      setConfig({ title, message, confirmText, cancelText, type, icon });
      setResolveRef(() => resolve);
      setIsOpen(true);
    });
  };

  const handleConfirm = () => {
    setIsOpen(false);
    resolveRef?.(true);
  };

  const handleCancel = () => {
    setIsOpen(false);
    resolveRef?.(false);
  };

  const ConfirmModal = () => {
    if (!isOpen) return null;

    const typeStyles = {
      warning: { bar: 'bg-warn', label: 'Confirmar', button: 'btn-primary' },
      danger: { bar: 'bg-bad', label: 'Acción destructiva', button: 'btn-danger' },
      info: { bar: 'bg-info', label: 'Confirmar', button: 'btn-primary' },
    };
    const style = typeStyles[config.type] || typeStyles.warning;
    const IconComponent = config.icon;

    return (
      <div
        className="modal-backdrop animate-fade-in z-[90]"
        onMouseDown={(e) => e.target === e.currentTarget && handleCancel()}
        onKeyDown={(e) => e.key === 'Escape' && handleCancel()}
      >
        <div className="modal max-w-md animate-scale-in overflow-hidden" role="alertdialog" aria-modal="true">
          <div className={`h-1 ${style.bar}`} />
          <div className="px-6 pt-5 pb-6">
            <p className="eyebrow flex items-center gap-2">
              {IconComponent && <IconComponent size={13} />}
              {style.label}
            </p>
            <h3 className="mt-2 text-xl font-semibold text-ink leading-snug">{config.title}</h3>
            <p className="mt-2 text-ink-2">{config.message}</p>
          </div>
          <div className="modal-foot">
            <button onClick={handleCancel} className="btn btn-ghost">
              {config.cancelText}
            </button>
            <button onClick={handleConfirm} className={`btn ${style.button}`} autoFocus>
              {config.confirmText}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return { confirm, ConfirmModal };
}
