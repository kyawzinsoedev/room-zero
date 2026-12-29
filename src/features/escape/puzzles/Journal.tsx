import { useText } from '../../../i18n/index';
import type { Item, Trial } from '../schema';

export function ResearchNote({ trial }: { trial: Trial }) {
  const t = useText();
  return <div className="research-note">
    <strong>{trial.digits}</strong>
    <p>{t('{count} present', { count: trial.present })} · {t('{count} correctly positioned', { count: trial.exact })}</p>
  </div>;
}

export function Journal({ items, found }: { items: Item[]; found: string[] }) {
  const t = useText();
  return <>
    <p>{t('“Present” includes digits in the correct position. Each trial gives exact counts.')}</p>
    <table className="clue-journal">
      <thead><tr><th scope="col">{t('Trial')}</th><th scope="col">{t('Code')}</th><th scope="col">{t('Present')}</th><th scope="col">{t('Correct position')}</th></tr></thead>
      <tbody>
        {items.map((item, index) => {
          const note = found.includes(item.id) ? item.note : undefined;
          return note
            ? <tr key={item.id}><th scope="row">{t(item.name)}</th><td>{note.digits}</td><td>{note.present}</td><td>{note.exact}</td></tr>
            : <tr key={item.id} className="undiscovered"><th scope="row">{t('Undiscovered note {number}', { number: index + 1 })}</th><td colSpan={3}>—</td></tr>;
        })}
      </tbody>
    </table>
  </>;
}
