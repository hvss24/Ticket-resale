import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const dismissToast = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, type }]);
    timers.current.set(id, setTimeout(() => dismissToast(id), 4200));
  }, [dismissToast]);

  const value = useMemo(() => ({ showToast }), [showToast]);
  return <ToastContext.Provider value={value}>
    {children}
    <div className="fixed right-4 top-20 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      {toasts.map((toast) => <div key={toast.id} role={toast.type === 'error' ? 'alert' : 'status'} className={`flex items-start justify-between gap-4 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.type === 'error' ? 'bg-rose-700' : toast.type === 'info' ? 'bg-slate-800' : 'bg-emerald-800'}`}>
        <span>{toast.message}</span>
        <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification" className="shrink-0 text-lg leading-4 opacity-80 hover:opacity-100">×</button>
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastProvider.');
  return context;
}
