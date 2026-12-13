import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, Delete, CornerDownLeft, Users, Clock, AlertTriangle } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { Page, PageHeader, StatStrip, Badge, EmptyState, initials } from '../components/ui';

const NIP_LENGTH = 4;
const SUCCESS_MS = 15000;
const ERROR_MS = 10000;

function isTypingTarget(el) {
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

// ---------- Formato ----------
const formatTime = (dateString) => {
  if (!dateString) return '—';
  if (dateString.includes(' ') && !dateString.includes('T')) {
    const [, time] = dateString.split(' ');
    const [hours, minutes] = time.split(':');
    return `${hours}:${minutes}`;
  }
  return new Date(dateString).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  let date;
  if (dateString.includes(' ') && !dateString.includes('T')) {
    const [datePart] = dateString.split(' ');
    const [year, month, day] = datePart.split('-');
    date = new Date(year, month - 1, day);
  } else {
    date = new Date(dateString);
  }
  return date.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
};

const formatLongDate = (dateString) =>
  dateString
    ? new Date(dateString).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

const formatDuration = (minutes) => {
  if (!minutes && minutes !== 0) return '—';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

function classifyError(message) {
  if (message.includes('NIP no válido') || message.includes('inactivo')) {
    return {
      type: 'nip_invalid',
      title: 'NIP no válido',
      description: 'El NIP no existe o el usuario está inactivo.',
      hint: 'Verifica el número o consulta en recepción.',
    };
  }
  if (message.includes('membresía ha expirado')) {
    return {
      type: 'membership_expired',
      title: 'Membresía vencida',
      description: 'La membresía de este usuario ya expiró.',
      hint: 'Puede renovarla en recepción para seguir entrando.',
    };
  }
  if (message.includes('no tiene membresía')) {
    return {
      type: 'no_membership',
      title: 'Sin membresía',
      description: 'Este usuario no tiene una membresía asignada.',
      hint: 'Recepción puede asignarle un plan.',
    };
  }
  return { type: 'unknown', title: 'No se pudo registrar', description: message, hint: null };
}

export default function CheckinPage() {
  const notification = useNotification();
  const location = useLocation();
  const navigate = useNavigate();

  const [nip, setNip] = useState('');
  const [loading, setLoading] = useState(false);
  const [todayCheckins, setTodayCheckins] = useState([]);
  const [currentlyInGym, setCurrentlyInGym] = useState([]);
  const [stats, setStats] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [pressedKey, setPressedKey] = useState(null);

  // Refs para evitar cierres obsoletos dentro de los listeners
  const nipRef = useRef('');
  const processingRef = useRef(false);
  const resultTimerRef = useRef(null);
  const handledSeqRef = useRef(null);

  const updateNip = (value) => {
    nipRef.current = value;
    setNip(value);
  };

  const loadData = useCallback(async () => {
    try {
      const [checkins, inGym, statsData] = await Promise.all([
        window.electron.checkins.getToday(),
        window.electron.checkins.getCurrentlyInGym(),
        window.electron.checkins.getStats('today'),
      ]);
      setTodayCheckins(checkins);
      setCurrentlyInGym(inGym);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading checkin data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => {
      clearInterval(interval);
      clearTimeout(resultTimerRef.current);
    };
  }, [loadData]);

  const showResult = (setter, value, ms) => {
    clearTimeout(resultTimerRef.current);
    setter(value);
    resultTimerRef.current = setTimeout(() => {
      setLastAction(null);
      setErrorInfo(null);
    }, ms);
  };

  const performCheckin = useCallback(async (nipValue) => {
    if (nipValue.length !== NIP_LENGTH) {
      notification.warning(`El NIP debe tener ${NIP_LENGTH} dígitos`);
      return;
    }
    if (processingRef.current) return;
    processingRef.current = true;
    setLoading(true);
    setErrorInfo(null);

    try {
      const result = await window.electron.checkins.checkInByNip(nipValue);
      setErrorInfo(null);
      showResult(setLastAction, result, SUCCESS_MS);
      notification.success(
        result.action === 'checkin' ? `Entrada registrada: ${result.user.nombre}` : `Salida registrada: ${result.user.nombre}`
      );
      loadData();
    } catch (error) {
      console.error('Check-in error:', error);
      const message = error.message || 'Error al procesar check-in';
      setLastAction(null);
      showResult(setErrorInfo, { ...classifyError(message), nip: nipValue }, ERROR_MS);
      setShakeKey((k) => k + 1);
    } finally {
      updateNip('');
      setLoading(false);
      processingRef.current = false;
    }
  }, [loadData, notification]);

  // Agregar / borrar dígitos (teclado físico o en pantalla)
  const pushDigit = useCallback((digit) => {
    if (processingRef.current) return;
    const current = nipRef.current;
    if (current.length >= NIP_LENGTH) return;
    const next = current + digit;
    updateNip(next);
    if (next.length === NIP_LENGTH) performCheckin(next);
  }, [performCheckin]);

  const popDigit = useCallback(() => {
    if (processingRef.current) return;
    updateNip(nipRef.current.slice(0, -1));
  }, []);

  const clearNip = useCallback(() => {
    if (processingRef.current) return;
    updateNip('');
  }, []);

  // NIP iniciado desde otra pantalla (App.jsx navega aquí con los dígitos tecleados)
  useEffect(() => {
    const { initialNip, nipSeq } = location.state || {};
    if (!initialNip || nipSeq === handledSeqRef.current) return;
    handledSeqRef.current = nipSeq;
    navigate(location.pathname, { replace: true, state: null });

    const value = initialNip.replace(/\D/g, '').slice(0, NIP_LENGTH);
    updateNip(value);
    if (value.length === NIP_LENGTH) performCheckin(value);
  }, [location.state, location.pathname, navigate, performCheckin]);

  // Teclado físico: se escucha en fase de captura para que App.jsx no lo procese también
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(document.activeElement)) return;

      let handled = true;
      if (/^[0-9]$/.test(e.key)) pushDigit(e.key);
      else if (e.key === 'Backspace') popDigit();
      else if (e.key === 'Escape' || e.key === 'Delete') clearNip();
      else if (e.key === 'Enter') performCheckin(nipRef.current);
      else handled = false;

      if (handled) {
        e.preventDefault();
        setPressedKey(e.key === 'Backspace' ? 'back' : e.key === 'Enter' ? 'enter' : e.key);
        setTimeout(() => setPressedKey(null), 120);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [pushDigit, popDigit, clearNip, performCheckin]);

  const inGymCount = currentlyInGym?.length || 0;
  const hasError = !!errorInfo;

  return (
    <Page>
      <PageHeader
        eyebrow="Recepción"
        title="Check-in"
        description={`${inGymCount} ${inGymCount === 1 ? 'persona dentro' : 'personas dentro'} en este momento.`}
        actions={
          <button onClick={loadData} className="btn btn-outline">
            <RefreshCw size={15} /> Actualizar
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* ============ Terminal de NIP ============ */}
        <section className="xl:col-span-5 rounded-md bg-rail text-rail-ink overflow-hidden">
          <div className="px-7 pt-7 pb-6">
            <div className="flex items-baseline justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rail-muted">Ingresa tu NIP</p>
              <p className="font-mono text-[11px] text-rail-muted">
                {loading ? 'procesando…' : `${nip.length}/${NIP_LENGTH}`}
              </p>
            </div>

            {/* 4 casillas de ancho fijo: cada dígito queda en su lugar */}
            <div
              key={shakeKey}
              className={`mt-5 grid grid-cols-4 gap-3 ${shakeKey ? 'animate-shake' : ''}`}
              role="group"
              aria-label="NIP de 4 dígitos"
            >
              {Array.from({ length: NIP_LENGTH }).map((_, i) => {
                const filled = i < nip.length;
                const isCurrent = i === nip.length && !loading;
                return (
                  <div
                    key={i}
                    className={`relative aspect-[4/5] flex items-center justify-center rounded border-2 transition-colors
                      ${hasError && !nip ? 'border-bad/70' : filled ? 'border-rail-ink' : isCurrent ? 'border-accent' : 'border-rail-2'}
                      ${filled ? 'bg-rail-2' : ''}`}
                  >
                    {filled ? (
                      <span className="font-mono font-semibold text-[44px] leading-none">{nip[i]}</span>
                    ) : isCurrent ? (
                      <span className="w-[3px] h-10 bg-accent animate-caret" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-rail-2" />
                    )}
                  </div>
                );
              })}
            </div>

            <p className={`mt-4 text-[13px] min-h-[20px] ${hasError ? 'text-bad' : 'text-rail-muted'}`}>
              {hasError
                ? `${errorInfo.title} · NIP ${errorInfo.nip}`
                : loading
                  ? 'Verificando…'
                  : 'El registro se hace solo al completar los 4 dígitos.'}
            </p>
          </div>

          {/* Teclado en pantalla */}
          <div className="grid grid-cols-3 border-t border-rail-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <KeypadKey key={d} pressed={pressedKey === d} onClick={() => pushDigit(d)} disabled={loading}>
                {d}
              </KeypadKey>
            ))}
            <KeypadKey onClick={popDigit} disabled={loading || !nip} pressed={pressedKey === 'back'} label="Borrar">
              <Delete size={20} />
            </KeypadKey>
            <KeypadKey pressed={pressedKey === '0'} onClick={() => pushDigit('0')} disabled={loading}>
              0
            </KeypadKey>
            <KeypadKey onClick={clearNip} disabled={loading || !nip} label="Limpiar">
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em]">Limpiar</span>
            </KeypadKey>
          </div>
          <button
            onClick={() => performCheckin(nipRef.current)}
            disabled={loading || nip.length !== NIP_LENGTH}
            className={`w-full h-14 flex items-center justify-center gap-2 font-semibold text-[14px] transition-colors
              ${pressedKey === 'enter' ? 'brightness-90' : ''}
              bg-accent text-on-accent disabled:bg-rail-2 disabled:text-rail-muted disabled:cursor-not-allowed`}
          >
            <CornerDownLeft size={17} /> Registrar
          </button>
        </section>

        {/* ============ Resultado ============ */}
        <section className="xl:col-span-7 flex flex-col gap-6">
          <div className="panel min-h-[340px] flex flex-col">
            {lastAction ? (
              <SuccessResult action={lastAction} onClose={() => setLastAction(null)} />
            ) : errorInfo ? (
              <ErrorResult info={errorInfo} onClose={() => setErrorInfo(null)} />
            ) : (
              <div className="flex-1 flex flex-col justify-center px-8 py-10">
                <p className="eyebrow">Último registro</p>
                <p className="font-display text-[34px] mt-3 text-ink">Esperando NIP</p>
                <p className="mt-2 text-ink-2 max-w-md">
                  Escribe el NIP con el teclado o con los botones. Desde cualquier pantalla, al teclear un número se abre el
                  check-in.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-muted">
                  <span><kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">0–9</kbd> dígito</span>
                  <span><kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">⌫</kbd> borrar</span>
                  <span><kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">Esc</kbd> limpiar</span>
                </div>
              </div>
            )}
          </div>

          <StatStrip
            items={[
              { label: 'Dentro ahora', value: inGymCount },
              { label: 'Entradas hoy', value: stats?.totalCheckins || 0 },
              { label: 'Estancia promedio', value: stats?.avgDurationMinutes ? formatDuration(stats.avgDurationMinutes) : '—' },
            ]}
          />
        </section>
      </div>

      {/* ============ Dentro ahora + historial ============ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mt-6">
        <section className="xl:col-span-4 panel overflow-hidden">
          <div className="panel-head">
            <h3 className="panel-title">Dentro del gimnasio</h3>
            <span className="font-mono text-xs text-muted">{inGymCount}</span>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {inGymCount === 0 ? (
              <EmptyState icon={Users} title="Nadie dentro" text="Las entradas aparecerán aquí." />
            ) : (
              <ul className="divide-y divide-line">
                {currentlyInGym.map((person) => (
                  <li key={person.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="avatar">{initials(person.userName)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{person.userName}</p>
                      <p className="text-xs text-muted truncate">{person.membership}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-medium num">{formatDuration(person.minutesInGym)}</p>
                      <p className="text-[11px] text-muted font-mono">desde {formatTime(person.checkInTime)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="xl:col-span-8 panel overflow-hidden">
          <div className="panel-head">
            <h3 className="panel-title">Registros de hoy</h3>
            <span className="text-xs text-muted">{todayCheckins.length} registros</span>
          </div>
          <div className="max-h-[420px] overflow-auto">
            {todayCheckins.length === 0 ? (
              <EmptyState icon={Clock} title="Sin registros hoy" />
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Membresía</th>
                    <th>Entrada</th>
                    <th>Salida</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {todayCheckins.map((checkin) => (
                    <tr key={checkin.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="avatar">{initials(checkin.userName)}</span>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{checkin.userName}</p>
                            <p className="text-[11px] text-muted font-mono">NIP {checkin.userNip}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-ink-2">{checkin.membership}</td>
                      <td className="font-mono">{formatTime(checkin.checkInTime)}</td>
                      <td className="font-mono">{checkin.checkOutTime ? formatTime(checkin.checkOutTime) : <span className="text-muted">—</span>}</td>
                      <td>
                        {checkin.isActive ? <Badge tone="ok">Dentro</Badge> : <Badge>Salió</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </Page>
  );
}

function KeypadKey({ children, onClick, disabled, pressed, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      className={`h-[68px] flex items-center justify-center font-mono text-[26px] border-r border-b border-rail-2 [&:nth-child(3n)]:border-r-0
        transition-colors select-none
        ${pressed ? 'bg-rail-2' : 'hover:bg-rail-2/60 active:bg-rail-2'}
        disabled:text-rail-muted/50 disabled:hover:bg-transparent disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  );
}

function SuccessResult({ action, onClose }) {
  const isIn = action.action === 'checkin';
  const u = action.user;
  const days = u.daysRemaining;
  const daysTone = days <= 5 ? 'bad' : days <= 10 ? 'warn' : null;

  return (
    <div className="animate-fade-in flex flex-col">
      <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-5 border-b border-line">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <Badge tone={isIn ? 'ok' : 'info'}>{isIn ? 'Entrada' : 'Salida'}</Badge>
            <span className="font-mono text-sm text-ink-2">
              {formatTime(isIn ? action.checkInTime : action.checkOutTime)}
            </span>
            {!isIn && action.sessionDurationFormatted && (
              <span className="text-sm text-muted">· estancia {action.sessionDurationFormatted}</span>
            )}
          </div>
          <h2 className="font-display text-[40px] mt-3 text-ink truncate">
            {u.nombre} {u.apellidoPaterno} {u.apellidoMaterno || ''}
          </h2>
          <p className="mt-1 text-ink-2">{isIn ? 'Bienvenido, que tengas buen entrenamiento.' : 'Hasta pronto.'}</p>
        </div>
        <button onClick={onClose} className="icon-btn" aria-label="Cerrar">
          <span className="text-lg leading-none">×</span>
        </button>
      </div>

      {u.autoClosedSessions > 0 && (
        <div className="mx-7 mt-5 flex items-start gap-3 px-4 py-3 rounded border border-warn/40 bg-warn/10 text-[13px]">
          <AlertTriangle size={16} className="text-warn mt-0.5 shrink-0" />
          <p className="text-ink-2">
            Se cerraron automáticamente {u.autoClosedSessions} sesión(es) de días anteriores sin salida registrada.
          </p>
        </div>
      )}

      <dl className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-line border-b border-line mt-0">
        <InfoCell label="Membresía" value={u.membership} />
        <InfoCell
          label="Días restantes"
          value={<span className={daysTone ? `text-${daysTone}` : ''}>{days}</span>}
          hint={days <= 5 ? 'Renovar pronto' : null}
          hintTone={daysTone}
        />
        <InfoCell label="Visitas del periodo" value={u.totalVisits} />
        <InfoCell label="Vence" value={formatLongDate(u.membershipEndDate)} hint={`Desde ${formatLongDate(u.membershipStartDate)}`} />
      </dl>

      {u.history && u.history.length > 0 && (
        <div className="max-h-48 overflow-y-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Duración</th>
              </tr>
            </thead>
            <tbody>
              {u.history.map((visit, idx) => (
                <tr key={idx}>
                  <td className="font-medium">
                    {formatDate(visit.checkInTime)}
                    {idx === 0 && <span className="ml-2 text-[11px] text-accent font-semibold uppercase tracking-wider">hoy</span>}
                  </td>
                  <td className="font-mono">{formatTime(visit.checkInTime)}</td>
                  <td className="font-mono">
                    {visit.checkOutTime ? formatTime(visit.checkOutTime) : <span className="text-ok font-sans text-xs font-semibold">Dentro</span>}
                  </td>
                  <td className="text-ink-2 num">{formatDuration(visit.duration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function InfoCell({ label, value, hint, hintTone }) {
  return (
    <div className="px-7 py-4 min-w-0">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 text-lg font-semibold text-ink truncate num">{value}</dd>
      {hint && <p className={`text-xs mt-0.5 ${hintTone ? `text-${hintTone}` : 'text-muted'}`}>{hint}</p>}
    </div>
  );
}

function ErrorResult({ info, onClose }) {
  return (
    <div className="animate-fade-in flex-1 flex flex-col">
      <div className="h-1 bg-bad rounded-t-md" />
      <div className="flex items-start justify-between gap-4 px-7 pt-6">
        <div>
          <Badge tone="bad">Acceso denegado</Badge>
          <h2 className="font-display text-[40px] mt-3 text-ink">{info.title}</h2>
          <p className="mt-1 text-ink-2">
            NIP ingresado <span className="font-mono font-semibold text-ink">{info.nip}</span>
          </p>
        </div>
        <button onClick={onClose} className="icon-btn" aria-label="Cerrar">
          <span className="text-lg leading-none">×</span>
        </button>
      </div>
      <div className="px-7 py-6">
        <p className="text-[15px] text-ink">{info.description}</p>
        {info.hint && <p className="mt-1.5 text-sm text-muted">{info.hint}</p>}
      </div>
    </div>
  );
}

// Clases de color usadas dinámicamente (para que Tailwind las genere)
// text-bad text-warn
