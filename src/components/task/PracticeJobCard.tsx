'use client';

import type { ReactNode } from 'react';
import { useJobCard } from '@/lib/job-card-context';
import type { Lang, Localized } from '@/lib/task-types';
import styles from '@/app/lessons/pilot/pilot.module.css';

/** The single instruction surface for account-free workplace simulations. */
export default function PracticeJobCard({ lang, help, children }: {
  lang: Lang; help?: Localized; children: ReactNode;
}) {
  const { step, correction } = useJobCard();
  const title = { en: 'Your next step', es: 'Tu siguiente paso' };
  return <aside className={styles.card} data-job-card aria-label={title[lang]}>
    <p className={styles.eyebrow}>{title[lang]}</p>
    <div aria-live="polite" aria-atomic="true">
      <h2>{step?.line[lang]}</h2>
      {correction && <p className={styles.correction} role="alert">{correction}</p>}
    </div>
    {help && <p className={styles.help}>{help[lang]}</p>}
    <div className={styles.actions}>{children}</div>
  </aside>;
}
