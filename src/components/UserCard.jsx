import { Mail, Phone, Edit2, Ban, CheckCircle, PhoneCall, CreditCard, PlusCircle } from 'lucide-react';
import { Badge, initials } from './ui';

export default function UserCard({ user, onEdit, onToggleActive, onAssignMembership, onRenewMembership }) {
  const fullName = `${user.nombre || ''} ${user.apellidoPaterno || ''} ${user.apellidoMaterno || ''}`.trim();
  const days = user.membership?.daysRemaining;
  const daysTone =
    days > 7 ? 'text-ok' : days > 3 ? 'text-warn' : days > 0 ? 'text-bad' : 'text-muted';
  const barTone =
    days > 7 ? 'bg-ok' : days > 3 ? 'bg-warn' : days > 0 ? 'bg-bad' : 'bg-muted';

  return (
    <div className={`panel p-5 flex flex-col gap-4 ${!user.activo ? 'opacity-60' : ''}`}>
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="avatar">
            {initials(`${user.nombre || ''} ${user.apellidoPaterno || ''}`)}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-ink truncate leading-snug">{fullName}</h3>
            <p className="text-xs text-muted font-mono mt-0.5">NIP {user.nip || '—'}</p>
          </div>
        </div>

        <Badge tone={user.activo ? 'ok' : undefined}>
          {user.activo ? 'Activo' : 'Inactivo'}
        </Badge>
      </div>

      {/* Datos de contacto */}
      <div className="space-y-1.5 text-sm text-ink-2">
        <div className="flex items-center gap-2 min-w-0">
          <Mail size={14} className="text-muted shrink-0" />
          <span className="truncate">{user.correo}</span>
        </div>

        <div className="flex items-center gap-2">
          <Phone size={14} className="text-muted shrink-0" />
          <span className="font-mono text-xs text-ink-2">{user.telefono}</span>
        </div>

        {user.telefonoEmergencia && (
          <div className="flex items-center gap-2">
            <PhoneCall size={14} className="text-muted shrink-0" />
            <span className="text-xs text-muted">Emergencia:</span>
            <span className="font-mono text-xs text-ink-2">{user.telefonoEmergencia}</span>
          </div>
        )}
      </div>

      {/* Membresía */}
      {user.membership ? (
        <div className="rounded border border-line bg-bg p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="eyebrow">Membresía</span>
            <span className={`text-xs font-semibold num ${daysTone}`}>
              {days > 0
                ? `${days} ${days === 1 ? 'día restante' : 'días restantes'}`
                : `Vencida hace ${Math.abs(days)} ${Math.abs(days) === 1 ? 'día' : 'días'}`}
            </span>
          </div>
          <p className="font-semibold text-sm text-ink mt-1 truncate">
            {user.membership.nombre}
          </p>
          <div className="mt-2 h-1.5 rounded-sm bg-surface-2 overflow-hidden">
            <div
              className={`h-full transition-all ${barTone}`}
              style={{
                width: `${Math.max(0, Math.min(100, (days / 30) * 100))}%`,
              }}
            />
          </div>
        </div>
      ) : (
        <div className="rounded border border-dashed border-line px-3 py-2.5 text-xs text-muted">
          Sin membresía asignada
        </div>
      )}

      {/* Acciones */}
      <div className="mt-auto pt-3 border-t border-line flex items-center gap-2">
        {user.membership ? (
          <>
            <button
              type="button"
              onClick={() => onAssignMembership(user)}
              className="btn btn-outline btn-sm flex-1"
              title="Cambiar membresía"
            >
              <CreditCard size={14} />
              Cambiar
            </button>
            <button
              type="button"
              onClick={() => onRenewMembership(user)}
              className="btn btn-outline btn-sm flex-1"
              title="Añadir membresía"
            >
              <PlusCircle size={14} />
              Añadir
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onAssignMembership(user)}
            className="btn btn-outline btn-sm flex-1"
            title="Asignar membresía"
          >
            <CreditCard size={14} />
            Asignar membresía
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(user)}
          className="icon-btn"
          title="Editar"
          aria-label="Editar"
        >
          <Edit2 size={15} />
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(user)}
          className={`icon-btn ${user.activo ? 'danger' : ''}`}
          title={user.activo ? 'Desactivar' : 'Activar'}
          aria-label={user.activo ? 'Desactivar' : 'Activar'}
        >
          {user.activo ? <Ban size={15} /> : <CheckCircle size={15} />}
        </button>
      </div>
    </div>
  );
}
