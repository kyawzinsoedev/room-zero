import { Check, ChevronRight, DoorOpen, LockKeyhole } from 'lucide-react';
import type { ReactNode } from 'react';

export function SelectionCard({ title, label, detail, preview, status, action, locked, completed, silent, onPlay,
  description, className }: {
  title: string;
  label: string;
  detail: string;
  preview: ReactNode;
  status: string;
  action: string;
  locked: boolean;
  completed: boolean;
  silent?: boolean;
  onPlay: () => void;
  description?: string;
  className?: string;
}) {
  const StatusIcon = locked ? LockKeyhole : completed ? Check : DoorOpen;
  return <article className={className ? 'room-card ' + className : 'room-card'} data-locked={locked}>
    <div className="room-preview">
      {preview}
      <span className="room-card-badge"><StatusIcon size={14} />{status}</span>
    </div>
    <div className="room-card-content">
      <div className="room-card-meta"><span>{label}</span><span>{detail}</span></div>
      <h2>{title}</h2>
      {description && <p className="room-card-description">{description}</p>}
      <button type="button" className="menu-action" data-silent={silent || undefined} disabled={locked} onClick={onPlay}>
        {action}{locked ? <LockKeyhole size={15} /> : <ChevronRight size={17} />}
      </button>
    </div>
  </article>;
}
