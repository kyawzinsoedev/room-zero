import { missingDiamond } from './cases/case-01/case';
import { silentBroadcast } from './cases/case-02/silentBroadcast';
import type { CaseFile } from './schema';

export const cases: readonly CaseFile[] = [missingDiamond, silentBroadcast];

export const caseUnlocked = (file: CaseFile, completed: string[]) =>
  !file.unlockAfter || completed.includes(file.unlockAfter) || completed.includes(file.id);

