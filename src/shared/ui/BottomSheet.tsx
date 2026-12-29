import type { ComponentProps } from 'react';
import { Modal } from './Modal';

export function BottomSheet({ className = '', ...props }: ComponentProps<typeof Modal>) {
  return <Modal {...props} className={'game-sheet ' + className} />;
}
