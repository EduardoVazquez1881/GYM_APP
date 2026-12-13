import { Calendar, Edit2, Ban, CheckCircle, Check } from 'lucide-react';
import { Badge } from './ui';

export default function MembershipCard({ membership, onEdit, onToggleActive }) {
  return (
    <div
      className={`panel p-5 flex flex-col ${!membership.activo ? 'opacity-60' : ''}`}
    >
      {/* Cabecera: nombre y estado */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-base text-ink truncate">
            {membership.nombre}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted num">
            <Calendar size={13} />
            <span>
              {membership.duracionDias} {membership.duracionDias === 1 ? 'día' : 'días'}
            </span>
          </div>
        </div>
        <Badge tone={membership.activo ? 'ok' : undefined}>
          {membership.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      </div>

      {/* Precio */}
      <div className="mt-4 pb-4 border-b border-line flex items-baseline gap-1">
        <span className="font-display num text-[32px] text-ink">
          ${membership.precio.toFixed(2)}
        </span>
      </div>

      {/* Contenido */}
      <div className="flex-1">
        {/* Descripción */}
        {membership.descripcion && (
          <p className="mt-4 text-sm text-ink-2 line-clamp-2">
            {membership.descripcion}
          </p>
        )}

        {/* Beneficios */}
        {membership.beneficios && membership.beneficios.length > 0 && (
          <div className="mt-4">
            <p className="eyebrow mb-2">Beneficios</p>
            <ul className="space-y-1.5">
              {membership.beneficios.slice(0, 3).map((beneficio, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-ink-2">
                  <Check size={14} className="text-ok shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{beneficio}</span>
                </li>
              ))}
              {membership.beneficios.length > 3 && (
                <li className="text-xs text-muted pl-5">
                  +{membership.beneficios.length - 3} más
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="mt-4 pt-4 border-t border-line flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(membership)}
          className="btn btn-outline btn-sm flex-1"
        >
          <Edit2 size={14} />
          Editar
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(membership)}
          className={`icon-btn ${membership.activo ? 'danger' : ''}`}
          title={membership.activo ? 'Desactivar' : 'Activar'}
          aria-label={membership.activo ? 'Desactivar' : 'Activar'}
        >
          {membership.activo ? <Ban size={15} /> : <CheckCircle size={15} />}
        </button>
      </div>
    </div>
  );
}
