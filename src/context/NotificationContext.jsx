import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const NotificationContext = createContext();

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    const notification = { id, message, type, isExiting: false };
    
    setNotifications(prev => [...prev, notification]);

    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }

    return id;
  }, []);

  const removeNotification = useCallback((id) => {
    // Primero marcar como saliendo para la animación
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isExiting: true } : n)
    );

    // Luego remover después de la animación
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 300);
  }, []);

  const success = useCallback((message, duration) => {
    return addNotification(message, 'success', duration);
  }, [addNotification]);

  const error = useCallback((message, duration) => {
    return addNotification(message, 'error', duration);
  }, [addNotification]);

  const warning = useCallback((message, duration) => {
    return addNotification(message, 'warning', duration);
  }, [addNotification]);

  const info = useCallback((message, duration) => {
    return addNotification(message, 'info', duration);
  }, [addNotification]);

  return (
    <NotificationContext.Provider value={{ success, error, warning, info, removeNotification }}>
      {children}
      <NotificationContainer 
        notifications={notifications} 
        onRemove={removeNotification} 
      />
    </NotificationContext.Provider>
  );
}

function NotificationContainer({ notifications, onRemove }) {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {notifications.map((notification) => (
        <Toast 
          key={notification.id} 
          notification={notification} 
          onRemove={onRemove} 
        />
      ))}
    </div>
  );
}

function Toast({ notification, onRemove }) {
  const { id, message, type, isExiting } = notification;

  const icons = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info
  };

  // Barra lateral de color según el tipo; el resto usa los tokens del tema
  const tone = {
    success: { bar: 'bg-ok', icon: 'text-ok' },
    error: { bar: 'bg-bad', icon: 'text-bad' },
    warning: { bar: 'bg-warn', icon: 'text-warn' },
    info: { bar: 'bg-info', icon: 'text-info' },
  };

  const Icon = icons[type];
  const style = tone[type] || tone.info;

  return (
    <div
      className={`relative overflow-hidden bg-rail text-rail-ink rounded
        pl-4 pr-2 py-2.5 flex items-center gap-3 min-w-[280px]
        shadow-[0_12px_32px_-12px_rgb(0_0_0/0.5)]
        ${isExiting ? 'animate-slide-out-right' : 'animate-slide-in-right'}`}
      role="alert"
    >
      <span className={`absolute left-0 top-0 bottom-0 w-[3px] ${style.bar}`} />
      <Icon size={16} className={style.icon} />
      <p className="flex-1 text-[13px] font-medium">{message}</p>
      <button
        onClick={() => onRemove(id)}
        className="p-1 rounded text-rail-muted hover:text-rail-ink hover:bg-rail-2 transition-colors"
        aria-label="Cerrar notificación"
      >
        <X size={14} />
      </button>
    </div>
  );
}
