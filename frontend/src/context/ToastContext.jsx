// frontend/src/context/ToastContext.jsx
import {
  createContext,
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from 'react';

export const ToastContext = createContext(null);

const MAX_TOASTS = 3;
const DURATION = 5000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map()); // id -> timeout handle

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const push = useCallback((type, message) => {
    // Dedupe: if the same message+type exists, reset its timer instead
    setToasts((prev) => {
      const existing = prev.find((t) => t.message === message && t.type === type);
      if (existing) {
        const timer = timersRef.current.get(existing.id);
        if (timer) clearTimeout(timer);
        timersRef.current.set(
          existing.id,
          setTimeout(() => removeToast(existing.id), DURATION)
        );
        return prev; // no state change — toast is already visible
      }

      const id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2, 9);
      const next = [...prev, { id, type, message }];

      // Cap at MAX_TOASTS — drop the oldest
      while (next.length > MAX_TOASTS) {
        const dropped = next.shift();
        const timer = timersRef.current.get(dropped.id);
        if (timer) {
          clearTimeout(timer);
          timersRef.current.delete(dropped.id);
        }
      }

      timersRef.current.set(
        id,
        setTimeout(() => removeToast(id), DURATION)
      );

      return next;
    });
  }, [removeToast]);

  // Cleanup all pending timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  // Stable API object — prevents unnecessary consumer re-renders
  const api = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Screen-reader announcement region — persistent, always mounted */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {toasts.length > 0 && toasts[toasts.length - 1].message}
      </div>

      {/* Visual toast container */}
      <div className="fixed z-[9999] bottom-4 right-4 left-4 sm:left-auto sm:w-96 flex flex-col gap-3 pointer-events-none">
        {toasts.map((t) => {
          const styles = {
            success: {
              bg: 'bg-emerald-50',
              border: 'border-emerald-200',
              iconBg: 'bg-emerald-500',
              text: 'text-emerald-800',
            },
            error: {
              bg: 'bg-red-50',
              border: 'border-red-200',
              iconBg: 'bg-red-500',
              text: 'text-red-800',
            },
            info: {
              bg: 'bg-blue-50',
              border: 'border-blue-200',
              iconBg: 'bg-blue-500',
              text: 'text-blue-800',
            },
          }[t.type];

          const role = t.type === 'error' ? 'alert' : 'status';

          return (
            <div
              key={t.id}
              role={role}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-lg animate-slide-in ${styles.bg} ${styles.border}`}
            >
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${styles.iconBg} text-white shadow-sm mt-0.5`}
                aria-hidden="true"
              >
                {t.type === 'success' && (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {t.type === 'error' && (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                {t.type === 'info' && (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>

              <div className={`flex-1 text-sm font-semibold pt-1.5 ${styles.text}`}>
                {t.message}
              </div>

              <button
                onClick={() => removeToast(t.id)}
                className="flex-shrink-0 text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label="Dismiss notification"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes slide-in {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-slide-in {
          animation: slide-in 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </ToastContext.Provider>
  );
}
