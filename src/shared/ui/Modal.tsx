import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useText } from '../../i18n/index';

export function Modal({ title, children, onClose, className = '', closeLabel = 'Close inspection' }: {
  title: string;
  children: ReactNode;
  onClose?: () => void;
  className?: string;
  closeLabel?: string;
}) {
  const t = useText();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={'modal ' + className}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose?.(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
    >
      <div className="modal-content">
        {onClose && <button type="button" className="icon-button close-modal" aria-label={t(closeLabel)} onClick={onClose}><X size={19} /></button>}
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
