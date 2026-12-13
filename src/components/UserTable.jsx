import { Mail, Phone, Edit2, Ban, CheckCircle, PhoneCall, PlusCircle } from 'lucide-react';
import { Badge, EmptyState, initials } from './ui';

export default function UserTable({ users, onEdit, onToggleActive, onRenewMembership }) {
  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th>Usuario</th>
              <th className="hidden sm:table-cell">Contacto</th>
              <th className="hidden md:table-cell">Emergencia</th>
              <th>Membresía</th>
              <th>Estado</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const fullName = `${user.nombre || ''} ${user.apellidoPaterno || ''} ${user.apellidoMaterno || ''}`.trim();
              const days = user.membership?.daysRemaining;
              const daysTone =
                days > 7 ? 'text-ok' : days > 3 ? 'text-warn' : days > 0 ? 'text-bad' : 'text-muted';

              return (
                <tr key={user.id} className={!user.activo ? 'opacity-55' : ''}>
                  {/* Usuario */}
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <span className="avatar">
                        {initials(`${user.nombre || ''} ${user.apellidoPaterno || ''}`)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-ink truncate">{fullName}</p>
                        <p className="text-[11px] text-muted font-mono">
                          NIP {user.nip || '—'}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Contacto */}
                  <td className="hidden sm:table-cell">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-ink-2">
                        <Mail size={13} className="text-muted shrink-0" />
                        <span className="truncate max-w-[190px]">{user.correo}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted font-mono">
                        <Phone size={13} className="text-muted shrink-0" />
                        <span>{user.telefono}</span>
                      </div>
                    </div>
                  </td>

                  {/* Emergencia */}
                  <td className="whitespace-nowrap hidden md:table-cell">
                    {user.telefonoEmergencia ? (
                      <div className="flex items-center gap-1.5 text-xs text-ink-2 font-mono">
                        <PhoneCall size={13} className="text-muted shrink-0" />
                        <span>{user.telefonoEmergencia}</span>
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  {/* Membresía */}
                  <td className="whitespace-nowrap">
                    {user.membership ? (
                      <div>
                        <p className="font-medium text-ink">{user.membership.nombre}</p>
                        <p className={`text-xs font-medium num ${daysTone}`}>
                          {days > 0
                            ? `${days} ${days === 1 ? 'día' : 'días'}`
                            : `Vencida hace ${Math.abs(days)} ${Math.abs(days) === 1 ? 'día' : 'días'}`}
                        </p>
                      </div>
                    ) : (
                      <Badge dot={false}>Sin membresía</Badge>
                    )}
                  </td>

                  {/* Estado */}
                  <td className="whitespace-nowrap">
                    {user.status === 'active' ? (
                      <Badge tone="ok">Activo</Badge>
                    ) : user.status === 'expired' ? (
                      <Badge tone="bad">Vencido</Badge>
                    ) : (
                      <Badge tone="warn">Pendiente</Badge>
                    )}
                  </td>

                  {/* Acciones */}
                  <td className="whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      {user.membership && onRenewMembership && (
                        <button
                          type="button"
                          onClick={() => onRenewMembership(user)}
                          className="icon-btn"
                          title="Añadir membresía"
                          aria-label="Añadir membresía"
                        >
                          <PlusCircle size={15} />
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {users.length === 0 && <EmptyState title="No se encontraron usuarios" />}
    </div>
  );
}
