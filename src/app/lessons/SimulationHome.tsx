import Link from 'next/link';
import type { Lang, Localized } from '@/lib/task-types';
import { ONBOARDING as C } from '@/lib/tasks/onboarding-pilot/content';
import { COPY } from '@/lib/tasks/workplace-pilot/content';
import styles from './pilot/pilot.module.css';

const HOME = {
  title: { en: 'Workplace practice', es: 'Práctica laboral' },
  intro: { en: 'One everyday computer task at a time. Practice on your own or with an advisor.', es: 'Una tarea cotidiana de computadora a la vez. Practica por tu cuenta o con un asesor.' },
  more: { en: 'More practice', es: 'Más práctica' },
  order: { en: 'Use a spreadsheet and write an order email. Optional keyboard practice comes first.', es: 'Usa una hoja de cálculo y escribe un correo de pedido. Puedes empezar con una práctica de teclado.' },
  openOrder: { en: 'Open supply-order practice', es: 'Abrir la práctica de pedidos' },
} satisfies Record<string, Localized>;

export default function SimulationHome({ lang }: { lang: Lang }) {
  return <main className={styles.pilot} lang={lang}>
    <header className={styles.header}><strong>{C.brand[lang]}</strong><Link href={`/lessons?lang=${lang === 'en' ? 'es' : 'en'}`}>{lang === 'en' ? 'Español' : 'English'}</Link></header>
    <div className={styles.welcome}>
      <h1>{HOME.title[lang]}</h1><p className={styles.intro}>{HOME.intro[lang]}</p>
      <section className={styles.start}>
        <p className={styles.eyebrow}>{C.beginner[lang]}</p><h2>{C.title[lang]}</h2><p>{C.description[lang]}</p>
        <div className={styles.actions}><Link className={styles.primaryLink} href={`/lessons/onboarding?lang=${lang}`}>{C.start[lang]} →</Link></div>
      </section>
      <section className={styles.start}>
        <p className={styles.eyebrow}>{HOME.more[lang]}</p><h2>{COPY.title[lang]}</h2><p>{HOME.order[lang]}</p>
        <Link href={`/lessons/pilot?lang=${lang}`}>{HOME.openOrder[lang]} →</Link>
      </section>
      <section className={styles.start}><Link href={`/lessons/reference?lang=${lang}`}>{COPY.reference[lang]}</Link></section>
    </div>
  </main>;
}
