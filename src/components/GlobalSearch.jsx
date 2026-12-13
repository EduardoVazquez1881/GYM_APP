import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Spinner, initials } from './ui';

const statusTone = {
  active: 'ok',
  expiring: 'warn',
  expired: 'bad',
};

export default function GlobalSearch({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);

  // Enfocar input cuando se abre
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Buscar usuarios
  const searchUsers = useCallback(async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    try {
      setLoading(true);
      const users = await window.electron.users.search(searchQuery);

      // Formatear resultados
      const formattedResults = users.slice(0, 8).map((user) => ({
        id: user.id,
        type: 'user',
        title: `${user.nombre} ${user.apellidoPaterno} ${user.apellidoMaterno || ''}`.trim(),
        subtitle: user.correo,
        extra: user.nip ? `NIP ${user.nip}` : null,
        membership: user.membership?.nombre || 'Sin membresía',
        membershipStatus: user.membership
          ? user.membership.daysRemaining > 7
            ? 'active'
            : user.membership.daysRemaining > 0
              ? 'expiring'
              : 'expired'
          : 'none',
        data: user,
      }));

      setResults(formattedResults);
      setSelectedIndex(0);
    } catch (error) {
      console.error('Error searching:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce de búsqueda
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(query);
    }, 200);

    return () => clearTimeout(timer);
  }, [query, searchUsers]);

  // Manejar teclas
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Seleccionar resultado
  const handleSelect = (result) => {
    if (result.type === 'user') {
      navigate('/users', { state: { searchUser: result.data.id } });
    }
    onClose();
  };

  // Scroll al elemento seleccionado
  useEffect(() => {
    if (resultsRef.current && results.length > 0) {
      const selectedEl = resultsRef.current.children[selectedIndex];
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex, results.length]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop !items-start pt-[14vh] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="modal max-w-xl overflow-hidden animate-scale-in bg-surface text-ink border-line"
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda rápida"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input de búsqueda */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
          <Search size={17} className="text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar usuarios por nombre, correo, teléfono o NIP…"
            className="flex-1 bg-transparent outline-none text-[15px] text-ink placeholder:text-muted"
            style={{ WebkitAppRegion: 'no-drag' }}
          />
          {loading && <Spinner size={15} className="text-accent shrink-0" />}
          <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-2 text-ink-2 border border-line shrink-0">
            ESC
          </kbd>
        </div>

        {/* Resultados */}
        <div ref={resultsRef} className="max-h-[380px] overflow-y-auto divide-y divide-line">
          {query && !loading && results.length === 0 && (
            <div className="px-6 py-12 text-center">
              <Search size={24} className="mx-auto mb-2.5 text-muted" />
              <p className="text-sm font-medium text-ink">Sin resultados para "{query}"</p>
              <p className="text-xs text-muted mt-1">Prueba con otro nombre, correo o NIP.</p>
            </div>
          )}

          {!query && !loading && (
            <div className="px-6 py-10 text-center">
              <p className="text-sm text-ink-2">Escribe para buscar usuarios registrados.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">↑</kbd>
                  <kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">↓</kbd>
                  <span>navegar</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-2">Enter</kbd>
                  <span>seleccionar</span>
                </span>
              </div>
            </div>
          )}

          {results.map((result, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={`${result.type}-${result.id}`}
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`px-4 py-3 cursor-pointer transition-colors flex items-center gap-3.5 ${
                  isSelected ? 'bg-surface-2' : 'bg-surface hover:bg-surface-2/60'
                }`}
              >
                <span className="avatar">{initials(result.title)}</span>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-ink truncate">{result.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted">
                    <span className="truncate">{result.subtitle}</span>
                    {result.extra && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-ink-2 shrink-0">{result.extra}</span>
                      </>
                    )}
                  </div>
                </div>

                <Badge tone={statusTone[result.membershipStatus]}>{result.membership}</Badge>

                <ArrowRight
                  size={15}
                  className={`shrink-0 ${isSelected ? 'text-accent' : 'text-muted'}`}
                />
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-line bg-bg text-xs text-muted flex items-center justify-between">
          <span>Búsqueda rápida</span>
          <span className="inline-flex items-center gap-1 font-mono">
            <kbd className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2 border border-line">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface-2 text-ink-2 border border-line">K</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
