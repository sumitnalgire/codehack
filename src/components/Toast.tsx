import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  const accentClass =
    toast.type === 'success'
      ? 'border-emerald-500/35 text-emerald-300'
      : toast.type === 'error'
        ? 'border-rose-500/35 text-rose-300'
        : 'border-cyan-500/35 text-cyan-300';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm animate-view-enter"
    >
      <div
        className={`flex items-center gap-3 rounded-lg border bg-[#131B2E] px-4 py-3 shadow-xl ${accentClass}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <p className="text-sm text-slate-100">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-2 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
