import { createContext, useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export const DialogPresentationControl = createContext<ReactNode>(null);

export function Brand() {
  return (
    <div className="brand" aria-label="LudoFrench">
      <img src="/marque.svg" width="41" height="41" alt="" />
      <span>
        Ludo<span className="brand-second">French</span>
      </span>
    </div>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  className = '',
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const presentation = useContext(DialogPresentationControl);
  useEffect(() => {
    const el = ref.current!;
    const before = document.activeElement as HTMLElement | null;
    el.showModal();
    return () => {
      el.close();
      before?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={`dialog ${className}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current!.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-heading">
        <h2 id={id}>{title}</h2>
        {presentation}
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Confirm({
  title,
  detail,
  label,
  onClose,
  onConfirm,
}: {
  title: string;
  detail: string;
  label: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{detail}</p>
      <div className="dialog-actions">
        <button className="btn quiet" onClick={onClose}>
          Annuler
        </button>
        <button
          className="btn primary"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {label}
        </button>
      </div>
    </Dialog>
  );
}
export function Underline() {
  return (
    <svg
      aria-hidden="true"
      className="paint-underline"
      viewBox="0 0 310 19"
      preserveAspectRatio="none"
    >
      <path
        fill="currentColor"
        d="M4 11C51 4 120 1 181 2c41 0 83 1 123 7 4 1 6 3 1 4-95-6-207-2-299 4-8 1-7-3-2-6Z"
      />
      <path fill="currentColor" opacity=".68" d="M87 16c65-6 128-7 181-4-65 1-120 4-181 6z" />
    </svg>
  );
}
