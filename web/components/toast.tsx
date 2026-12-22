"use client";

// Pemberitahuan kecil di bawah layar (status transaksi, error).

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type Link = { href: string; label: string };
type Notify = (message: string, link?: Link, sticky?: boolean) => void;
const ToastContext = createContext<Notify>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; link?: Link } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback<Notify>((message, link, sticky) => {
    setToast({ message, link });
    clearTimeout(timer.current);
    if (!sticky) timer.current = setTimeout(() => setToast(null), 7000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {toast && (
          <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-lg bg-espresso px-4 py-3 text-sm text-white shadow-lg">
            <span>
              {toast.message}
              {toast.link && (
                <>
                  {" "}
                  <a href={toast.link.href} target="_blank" rel="noreferrer" className="underline">
                    {toast.link.label}
                  </a>
                </>
              )}
            </span>
            <button onClick={() => setToast(null)} aria-label="Tutup" className="text-white/70 hover:text-white">
              ×
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Notify {
  return useContext(ToastContext);
}
