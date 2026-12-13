import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Primitivas de interfaz compartidas.
 * Usan las clases definidas en src/index.css (panel, btn, badge, modal...)
 * y los colores semánticos (bg-surface, text-ink, border-line, text-accent...).
 */

/** Contenedor estándar de página */
export function Page({ children, className = '' }) {
  return <div className={`min-h-full px-8 pb-12 ${className}`}>{children}</div>;
}

/**
 * Encabezado de página: etiqueta pequeña + título condensado + acciones.
 * Termina con una regla fuerte, sin iconos decorativos ni degradados.
 */
export function PageHeader({ eyebrow, title, description, actions, children }) {
  return (
    <header className="pt-8 pb-5 mb-6 border-b border-line-strong">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="font-display text-[42px] text-ink">{title}</h1>
          {description && <p className="mt-2 text-ink-2 max-w-2xl">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/**
 * Tira de cifras separadas por líneas verticales.
 * items: [{ label, value, hint?, tone?: 'ok'|'warn'|'bad'|'info'|'accent' }]
 */
const toneText = {
  ok: 'text-ok',
  warn: 'text-warn',
  bad: 'text-bad',
  info: 'text-info',
  accent: 'text-accent',
};

export function StatStrip({ items, className = '' }) {
  return (
    <div
      className={`panel grid divide-x divide-line ${className}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item, i) => (
        <div key={i} className="px-5 py-4 min-w-0">
          <p className="eyebrow truncate">{item.label}</p>
          <p className={`font-display num text-[34px] mt-2 ${item.tone ? toneText[item.tone] : 'text-ink'}`}>
            {item.value}
          </p>
          {item.hint && <p className="mt-1.5 text-xs text-muted truncate">{item.hint}</p>}
        </div>
      ))}
    </div>
  );
}

/** Insignia de estado. tone: ok | warn | bad | info | accent | (neutral) */
export function Badge({ tone, dot = true, children, className = '' }) {
  return (
    <span className={`badge ${tone ? `badge-${tone}` : ''} ${dot ? '' : 'no-dot'} ${className}`}>
      {children}
    </span>
  );
}

/** Estado vacío sobrio */
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-14">
      {Icon && <Icon size={28} className="text-muted mb-3" />}
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 text-sm text-muted max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/**
 * Modal base. size: sm | md | lg | xl
 * Cierra con Escape y clic en el fondo.
 */
const modalSizes = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
};

export function Modal({ open = true, onClose, eyebrow, title, size = 'md', children, footer, bodyClassName = '' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal animate-scale-in ${modalSizes[size] || modalSizes.md}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
            <h2 className="text-lg font-semibold text-ink leading-tight">{title}</h2>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="icon-btn -mr-1" aria-label="Cerrar">
              <X size={18} />
            </button>
          )}
        </div>
        <div className={`modal-body ${bodyClassName}`}>{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Campo de formulario con etiqueta, error y ayuda */
export function Field({ label, error, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="field-label">
          {label}
          {required && <span className="text-accent ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

/** Iniciales a partir de un nombre */
// eslint-disable-next-line react-refresh/only-export-components
export function initials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '—'
  );
}

/** Spinner pequeño */
export function Spinner({ size = 16, className = '' }) {
  return (
    <span
      className={`inline-block rounded-full border-2 border-current border-t-transparent animate-spin ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
