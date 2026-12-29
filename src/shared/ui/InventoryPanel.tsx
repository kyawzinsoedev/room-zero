import type { ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import { useText } from '../../i18n/index';

export function InventoryPanel({ slots, collected, icon, onInspect, title = 'Inventory' }: {
  slots: number;
  collected: { id: string; name: string }[];
  icon: (id: string) => ReactNode;
  onInspect: (id: string) => void;
  title?: string;
}) {
  const t = useText();
  return <section className="side-panel inventory-panel">
    <div className="side-title"><BookOpen size={17} /><h2>{t(title)}</h2></div>
    <div className="inventory">
      {Array.from({ length: slots }, (_, index) => {
        const item = collected[index];
        return item ? (
          <button type="button" className="inventory-slot has-item" key={item.id} onClick={() => onInspect(item.id)} aria-label={t('Inspect {name}', { name: t(item.name) })}>
            <span>{icon(item.id)}</span><small>{t(item.name)}</small>
          </button>
        ) : <div className="inventory-slot" key={index}><span className="empty-slot">+</span><small>{t('Empty')}</small></div>;
      })}
    </div>
  </section>;
}
