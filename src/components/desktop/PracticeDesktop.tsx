'use client';

import { useState, type ReactNode } from 'react';
import { Globe, Mail, Table2, Minus, X, FileText, StickyNote } from 'lucide-react';
import DesktopWallpaper from '@/components/DesktopWallpaper';
import type { Lang, Localized } from '@/lib/task-types';
import styles from '@/app/lessons/pilot/computer.module.css';

export type PracticeTab = { key: string; label: Localized; address: string; content: ReactNode };
export type PracticeDesktopProps = { lang: Lang; card: ReactNode; tabs: PracticeTab[]; activeTab: string; onTab: (key: string) => void; printContent?: ReactNode };

/** Same desktop metaphor as Story, with lesson-owned apps and no fictional identity. */
export default function PracticeDesktop({ lang, card, tabs, activeTab, onTab, printContent }: PracticeDesktopProps) {
  const [visible, setVisible] = useState(true);
  const current = tabs.find(tab => tab.key === activeTab) ?? tabs[0];
  const icon = (key: string) => key === 'sheet' ? <Table2 size={20}/> : key === 'mail' ? <Mail size={20}/> : key === 'notes' ? <StickyNote size={20}/> : <FileText size={20}/>;
  const open = (key: string) => { onTab(key); setVisible(true); };
  return <div className={styles.computer}>
    <div className={styles.wallpaper}><DesktopWallpaper scene="harborside-open" /></div>
    <div className={styles.desktopLayout}>
      {card}
      <div className={styles.windowArea}>
        {!visible && <div className={styles.desktopIcons}>{tabs.map(tab => <button key={tab.key} onClick={() => open(tab.key)}>{icon(tab.key)}{tab.label[lang]}</button>)}</div>}
        <section className={styles.browser} hidden={!visible} aria-label={lang === 'en' ? 'Practice browser' : 'Navegador de práctica'}>
          <div className={styles.tabs} role="tablist" aria-label={lang === 'en' ? 'Browser tabs' : 'Pestañas del navegador'}>{tabs.map(tab => <button key={tab.key} role="tab" id={`pilot-tab-${tab.key}`} aria-selected={current.key === tab.key} aria-controls={`pilot-panel-${tab.key}`} onClick={() => open(tab.key)}>{icon(tab.key)}{tab.label[lang]}</button>)}<div className={styles.windowButtons}><button aria-label={lang === 'en' ? 'Minimize browser' : 'Minimizar navegador'} onClick={() => setVisible(false)}><Minus size={17}/></button><button aria-label={lang === 'en' ? 'Close browser window' : 'Cerrar ventana del navegador'} onClick={() => setVisible(false)}><X size={17}/></button></div></div>
          <div className={styles.address}><Globe size={16}/><span>{current.address}</span></div>
          {tabs.map(tab => <div key={tab.key} role="tabpanel" id={`pilot-panel-${tab.key}`} aria-labelledby={`pilot-tab-${tab.key}`} hidden={tab.key !== current.key} className={styles.appContent}>{tab.content}</div>)}
        </section>
      </div>
    </div>
    <nav className={styles.shelf} aria-label={lang === 'en' ? 'Desktop apps' : 'Aplicaciones del escritorio'}><button aria-label={lang === 'en' ? 'Browser' : 'Navegador'} onClick={() => setVisible(!visible)}><Globe size={25}/></button>{tabs.map(tab => <button key={tab.key} aria-label={tab.label[lang]} aria-pressed={visible && current.key === tab.key} onClick={() => open(tab.key)}>{icon(tab.key)}</button>)}</nav>
    <div className={styles.printOnly}>{printContent}</div>
  </div>;
}
