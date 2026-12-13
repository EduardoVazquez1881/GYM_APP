import { Edit2, Ban, CheckCircle } from 'lucide-react';
import { Badge, EmptyState } from './ui';

export default function MembershipTable({ memberships, onEdit, onToggleActive }) {
  return (
    <div className="panel overflow-hidden">
      {memberships.length === 0 ? (
        <EmptyState title="No se encontraron membresías" />
      ) : (
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Membresía</th>
                <th>Duración</th>
                <th>Precio</th>
                <th>Beneficios</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {memberships.map((membership) => (
                <tr
                  key={membership.id}
                  className={!membership.activo ? 'opacity-55' : ''}
                >
                  {/* Membresía */}
                  <td>
                    <div className="font-medium text-ink">{membership.nombre}</div>
                    {membership.descripcion && (
                      <div className="text-xs text-muted line-clamp-1 mt-0.5">
                        {membership.descripcion}
                      </div>
                    )}
                  </td>

                  {/* Duración */}
                  <td className="whitespace-nowrap text-ink-2 num">
                    {membership.duracionDias} {membership.duracionDias === 1 ? 'día' : 'días'}
                  </td>

                  {/* Precio */}
                  <td className="whitespace-nowrap">
                    <span className="font-display num text-lg text-ink">
                      ${membership.precio.toFixed(2)}
                    </span>
                  </td>

                  {/* Beneficios */}
                  <td>
                    {membership.beneficios && membership.beneficios.length > 0 ? (
                      <span className="text-ink-2 num">
                        {membership.beneficios.length}{' '}
                        {membership.beneficios.length === 1 ? 'beneficio' : 'beneficios'}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  {/* Estado */}
                  <td className="whitespace-nowrap">
                    <Badge tone={membership.activo ? 'ok' : undefined}>
                      {membership.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </td>

                  {/* Acciones */}
                  <td className="whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(membership)}
                        className="icon-btn"
                        title="Editar"
                        aria-label="Editar"
                      >
                        <Edit2 size={15} />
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
