import { ChevronRight, Play, Settings2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useText } from '../../i18n';
import { Modal } from './Modal';

export function PausePanel({ onClose, onSettings, children }: {
  onClose: () => void;
  onSettings: () => void;
  children: ReactNode;
}) {
  const t = useText();
  return <Modal title={t('Paused')} className="pause-modal" onClose={onClose} closeLabel="Close">
    <div className="pause-actions">
      <button type="button" className="menu-action menu-primary" onClick={onClose} data-initial-focus><Play size={18} />{t('Resume')}<ChevronRight size={17} /></button>
      <button type="button" className="menu-action" onClick={onSettings}><Settings2 size={18} />{t('Settings')}<ChevronRight size={17} /></button>
      {children}
    </div>
  </Modal>;
}
