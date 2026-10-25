"use client";

import { useSyncExternalStore } from 'react';
import { hasStorageFailure, subscribeStorageFailures } from '@/lib/storage';
import type { Lang } from '@/lib/task-types';

/** Recovery belongs inside the Job Card; drafts never create another instruction surface. */
export default function StorageRecoveryNotice({ lang }: { lang: Lang }) {
  const failed = useSyncExternalStore(subscribeStorageFailures, hasStorageFailure, () => false);
  if (!failed) return null;
  return <p role="alert" data-testid="storage-recovery" className="mt-2 text-sm text-amber-900">
    {lang === 'en'
      ? 'This browser could not keep a recovery copy. Your unsaved work is only in this tab. Keep it open until saving succeeds; retry if saving fails.'
      : 'Este navegador no pudo guardar una copia de recuperación. Tu trabajo sin guardar solo está en esta pestaña. Mantenla abierta hasta que se guarde; vuelve a intentar si falla.'}
  </p>;
}
