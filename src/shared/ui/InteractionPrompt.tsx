import { Crosshair } from 'lucide-react';
import { useText } from '../../i18n';

export function InteractionPrompt({ name }: { name: string }) {
  const t = useText();
  return <span className="interaction-prompt" aria-hidden="true"><Crosshair size={15} />{t('Inspect {name}', { name: t(name) })}</span>;
}
