import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast?.open) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast?.open) return null;

  const variants = {
    success: {
      container: 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600 dark:text-emerald-400'
    },
    warning: {
      container: 'bg-amber-50 dark:bg-amber-950/90 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100',
      icon: AlertTriangle,
      iconColor: 'text-amber-600 dark:text-amber-400'
    },
    error: {
      container: 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100',
      icon: XCircle,
      iconColor: 'text-red-600 dark:text-red-400'
    },
    info: {
      container: 'bg-card border-primary/40 text-foreground',
      icon: Info,
      iconColor: 'text-primary'
    }
  };

  const style = variants[toast.type] || variants.info;
  const Icon = style.icon;

  return (
    <div className="fixed top-5 right-5 z-[60] max-w-sm w-full animate-in fade-in slide-in-from-top-3 duration-200">
      <div className={`flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-sm ${style.container}`}>
        <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${style.iconColor}`} />
        <div className="flex-1 min-w-0">
          {toast.title && <p className="text-xs font-black leading-tight">{toast.title}</p>}
          {toast.message && <p className="text-xs opacity-90 mt-0.5 leading-snug">{toast.message}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Cerrar notificación"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
