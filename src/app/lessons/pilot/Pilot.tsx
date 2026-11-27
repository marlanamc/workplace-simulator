'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PracticeJobCardProvider, useJobCard } from '@/lib/job-card-context';
import { COPY, KEYBOARD, STEPS, SUPPLIES, correctKeyboard, correctOrder, emailReady, orderValue } from '@/lib/tasks/workplace-pilot/content';
import type { Lang, Localized } from '@/lib/task-types';
import styles from './pilot.module.css';
import PracticeJobCard from '@/components/task/PracticeJobCard';
import Desktop from '@/components/desktop/Desktop';
import SupplySheet from './SupplySheet';
import PilotMail from './PilotMail';

type Stage = 'welcome' | 'keyboard' | 'inventory' | 'email' | 'review' | 'complete';
export default function Pilot({ initialLang }: { initialLang: Lang }) {
  const [run, setRun] = useState(0);
  const [runLang, setRunLang] = useState(initialLang);
  return <PracticeJobCardProvider key={run}><Workspace initialLang={runLang} restart={(lang) => { setRunLang(lang); setRun(n => n + 1); }} /></PracticeJobCardProvider>;
}

function Workspace({ initialLang, restart }: { initialLang: Lang; restart: (lang: Lang) => void }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = (copy: Localized) => copy[lang];
  const [stage, setStage] = useState<Stage>('welcome');
  const [name, setName] = useState('');
  const [keyIndex, setKeyIndex] = useState(0);
  const [text, setText] = useState('');
  const [keyboardDone, setKeyboardDone] = useState(false);
  const [row, setRow] = useState(0);
  const [orders, setOrders] = useState(['', '', '']);
  const [activeApp, setActiveApp] = useState('notes');
  const [mailDraftOpen, setMailDraftOpen] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [support, setSupport] = useState('unspecified');
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpUsed, setHelpUsed] = useState(false);
  const { reportStep, correct, clearCorrection } = useJobCard();
  const inventoryInstruction = useMemo(() => ({ en: `Select cell D${row + 2} · ${SUPPLIES[row].name.en}. ${STEPS.inventory.en}`, es: `Selecciona la celda D${row + 2} · ${SUPPLIES[row].name.es}. ${STEPS.inventory.es}` }), [row]);
  const instruction = stage === 'keyboard' ? KEYBOARD[keyIndex].goal : stage === 'inventory' ? inventoryInstruction : stage === 'email' ? mailDraftOpen ? STEPS.emailCompose : STEPS.email : stage === 'review' ? STEPS.review : STEPS.complete;
  const help = stage === 'keyboard' ? KEYBOARD[keyIndex].help : stage === 'inventory' ? STEPS.inventoryHelp : STEPS.emailHelp;
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    if (stage === 'welcome') return;
    reportStep({ id: 'workplace-pilot', line: instruction, stepIndex: stage === 'keyboard' ? keyIndex : row, stepCount: stage === 'keyboard' ? 4 : 3, showMeActive: false, canShowMe: false });
    return () => reportStep(null, 'workplace-pilot');
  }, [instruction, keyIndex, row, stage, reportStep]);
  useEffect(() => {
    if (stage === 'welcome' || stage === 'complete') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stage]);
  const go = (next: Stage) => { clearCorrection(); setHelpOpen(false); setStage(next); if (next === 'keyboard') setActiveApp('notes'); if (next === 'inventory') setActiveApp('sheet'); if (next === 'review' || next === 'complete') setActiveApp('record'); };
  function advance() {
    if (stage === 'keyboard') {
      if (!correctKeyboard(text, keyIndex, lang)) return correct(t(COPY.keyError));
      if (keyIndex === KEYBOARD.length - 1) { setKeyboardDone(true); go('inventory'); }
      else { const next = keyIndex + 1; setKeyIndex(next); setText(KEYBOARD[next].initial?.[lang] ?? ''); setHelpOpen(false); clearCorrection(); }
    } else if (stage === 'inventory') {
      if (!correctOrder(orders[row], row)) return correct(t(COPY.stockError));
      if (row === SUPPLIES.length - 1) {
        const invalid = orders.findIndex((value, i) => !correctOrder(value, i));
        if (invalid >= 0) { setRow(invalid); return correct(t(COPY.stockError)); }
        go('email');
      }
      else { setRow(row + 1); clearCorrection(); }
    } else if (stage === 'email') {
      if (recipient.trim().toLowerCase() !== 'supplies@example.com') return correct(t(COPY.recipientError));
      if (!emailReady(subject, message)) return correct(t(COPY.emailError));
      setReviewed(false); go('review');
    } else if (stage === 'review') {
      const invalid = orders.findIndex((value, i) => !correctOrder(value, i));
      if (invalid >= 0) { setRow(invalid); go('inventory'); return; }
      if (!reviewed) return correct(t(COPY.reviewError));
      go('complete');
    }
  }
  const supportText = support === 'alone' ? COPY.alone : support === 'advisor' ? COPY.advisor : COPY.unspecified;
  function download() {
    const body = [t(COPY.brand), t(COPY.complete), name, t(COPY.title), ...SUPPLIES.map((item, i) => `${t(item.name)} | ${t(COPY.have)}: ${item.stock} | ${t(COPY.need)}: ${item.target} | ${t(COPY.order)}: ${orderValue(orders[i], i)}`), `${t(COPY.total)}: ${orders.reduce((sum, value, i) => sum + orderValue(value, i), 0)}`, `${t(COPY.to)}: supplies@example.com`, `${t(COPY.subject)}: ${subject}`, message, t(keyboardDone ? COPY.keyboardDone : COPY.keyboardSkipped), `${t(COPY.helpUsed)}: ${t(helpUsed ? COPY.yes : COPY.no)}`, `${t(COPY.support)}: ${t(supportText)}`, t(COPY.evidence), t(COPY.disclaimer)].join('\n\n');
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'workplace-practice.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const sheet = <section className={styles.sheet}><h2>{t(COPY.sheet)}</h2><div className={styles.tableScroll}><table><thead><tr><th>{t(COPY.item)}</th><th>{t(COPY.have)}</th><th>{t(COPY.need)}</th><th>{t(COPY.order)}</th></tr></thead><tbody>{SUPPLIES.map((item, i) => <tr key={item.name.en}><th scope="row">{t(item.name)}</th><td>{item.stock}</td><td>{item.target}</td><td>{orderValue(orders[i], i)}</td></tr>)}</tbody></table></div><p>{t(COPY.total)}: <strong>{orders.reduce((sum, value, i) => sum + orderValue(value, i), 0)}</strong></p></section>;
  const record = <div className={styles.work}>
    <section><p className={styles.eyebrow}>{t(COPY.brand)}</p><h1>{t(stage === 'complete' ? COPY.complete : COPY.review)}</h1>{name && <p>{name}</p>}</section>
    {sheet}
    <section><h2>{t(COPY.email)}</h2><p>{t(COPY.to)}: {recipient}</p><h3>{subject}</h3><p className={styles.emailBody}>{message}</p></section>
    {stage === 'review' && <section><label className={styles.checkbox}><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />{t(COPY.reviewed)}</label><label>{t(COPY.support)}<select value={support} onChange={e => setSupport(e.target.value)}><option value="unspecified">{t(COPY.unspecified)}</option><option value="alone">{t(COPY.alone)}</option><option value="advisor">{t(COPY.advisor)}</option></select></label></section>}
    {stage === 'complete' && <section><p>{t(COPY.evidence)}</p><ul><li>{t(keyboardDone ? COPY.keyboardDone : COPY.keyboardSkipped)}</li><li>{t(COPY.helpUsed)}: {t(helpUsed ? COPY.yes : COPY.no)}</li><li>{t(COPY.support)}: {t(supportText)}</li></ul><p>{t(COPY.disclaimer)}</p><p>{t(COPY.later)}</p></section>}
  </div>;
  const card = <PracticeJobCard lang={lang} help={helpOpen ? help : undefined}>
    {stage !== 'complete' && stage !== 'email' && <button className={styles.primary} onClick={advance}>{t(stage === 'review' ? COPY.finish : COPY.check)}</button>}
    {stage !== 'complete' && stage !== 'review' && <button aria-expanded={helpOpen} onClick={() => { setHelpOpen(!helpOpen); setHelpUsed(true); }}>{t(COPY.help)}</button>}
    {stage === 'keyboard' && <button onClick={() => go('inventory')}>{t(COPY.direct)}</button>}
    {stage === 'inventory' && row > 0 && <button onClick={() => { setRow(row - 1); clearCorrection(); }}>{t(COPY.back)}</button>}
    {(stage === 'review' || stage === 'complete') && <button onClick={() => { go('email'); setActiveApp('mail'); }}>{t(COPY.revise)}</button>}
    {stage === 'complete' && <><button className={styles.primary} onClick={() => window.print()}>{t(COPY.print)}</button><button onClick={download}>{t(COPY.download)}</button></>}
    <button className={styles.quiet} onClick={() => { if (window.confirm(t(COPY.resetConfirm))) restart(lang); }}>{t(COPY.reset)}</button>
  </PracticeJobCard>;
  const notes = <div className={styles.work}><p className={styles.eyebrow}>{keyIndex + 1} / {KEYBOARD.length}</p><h1>{t(COPY.notes)}</h1><pre className={styles.example}>{KEYBOARD[keyIndex].target[lang]}</pre><label>{t(COPY.text)}<textarea key={keyIndex} spellCheck={false} autoCapitalize="off" autoComplete="off" value={text} onChange={e => setText(e.target.value)} /></label></div>;
  return <main className={styles.pilot} lang={lang}>
    <header className={styles.header}><strong>{t(COPY.brand)}</strong>{stage === 'welcome' && <button onClick={() => setLang(lang === 'en' ? 'es' : 'en')}>{lang === 'en' ? 'Español' : 'English'}</button>}<span>{t(COPY.pilot)}</span></header>
    {stage === 'welcome' ? <div className={styles.welcome}>
      <p className={styles.eyebrow}>{t(COPY.pace)}</p><h1>{t(COPY.title)}</h1><p className={styles.intro}>{t(COPY.intro)}</p>
      <label className={styles.name}>{t(COPY.name)}<input autoComplete="off" maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
      <section className={styles.start}><h2>{t(COPY.keyboard)}</h2><p>{t(COPY.keyboardIntro)}</p><div className={styles.actions}><button className={styles.primary} onClick={() => go('keyboard')}>{t(COPY.start)} <span aria-hidden>→</span></button><button onClick={() => go('inventory')}>{t(COPY.direct)}</button></div></section>
      <p className={styles.privacy}>{t(COPY.privacy)}</p><Link href={`/lessons/reference?lang=${lang}`}>{t(COPY.reference)}</Link>
    </div> : <Desktop practice={{
      lang, card, activeTab: activeApp, onTab: (key) => { if (key === 'mail' && stage === 'review') { go('email'); setReviewed(false); } setActiveApp(key); }, printContent: stage === 'complete' ? record : undefined,
      tabs: stage === 'keyboard' ? [{ key: 'notes', label: COPY.notes, address: 'notes.practice / notepad', content: notes }] : [
        { key: 'sheet', label: { en: 'Sheets', es: 'Hojas de cálculo' }, address: 'sheets.practice / supply-order', content: <SupplySheet lang={lang} orders={orders} onChange={(i, value) => { setOrders(old => old.map((v, n) => n === i ? value : v)); setReviewed(false); if (stage === 'complete') { setRow(i); go('inventory'); } }} /> },
        { key: 'mail', label: { en: 'WorkMail', es: 'WorkMail' }, address: 'mail.practice / inbox', content: <PilotMail onCompose={setMailDraftOpen} lang={lang} recipient={recipient} subject={subject} message={message} onRecipient={setRecipient} onSubject={setSubject} onMessage={setMessage} sent={stage === 'complete'} onSend={() => { if (stage !== 'email') { correct(t(COPY.finishSheet)); return; } advance(); }} /> },
        ...(stage === 'review' || stage === 'complete' ? [{ key: 'record', label: COPY.review, address: 'practice / work-record', content: record }] : []),
      ],
    }} />}
  </main>;
}
