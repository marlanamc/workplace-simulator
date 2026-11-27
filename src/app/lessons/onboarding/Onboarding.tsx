'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FileText, Check, Inbox, UserRound, Paperclip } from 'lucide-react';
import Desktop from '@/components/desktop/Desktop';
import PracticeJobCard from '@/components/task/PracticeJobCard';
import { PracticeJobCardProvider, useJobCard } from '@/lib/job-card-context';
import { ONBOARDING as C, INSTRUCTIONS as I, HELP, PRACTICE_FILES, validPracticeFile, validProfileName } from '@/lib/tasks/onboarding-pilot/content';
import type { Lang, Localized } from '@/lib/task-types';
import shared from '../pilot/pilot.module.css';
import styles from './onboarding.module.css';

type Section = 'home' | 'profile' | 'documents' | 'review';

export default function Onboarding({ initialLang }: { initialLang: Lang }) {
  const [run, setRun] = useState(0);
  const [lang, setLang] = useState(initialLang);
  return <PracticeJobCardProvider key={run}>
    <Session lang={lang} setLang={setLang} restart={() => setRun(n => n + 1)} />
  </PracticeJobCardProvider>;
}

function Session({ lang, setLang, restart }: { lang: Lang; setLang: (lang: Lang) => void; restart: () => void }) {
  const t = (copy: Localized) => copy[lang];
  const [started, setStarted] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('mail');
  const [section, setSection] = useState<Section>('home');
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [selectedFile, setSelectedFile] = useState('');
  const [attachment, setAttachment] = useState('');
  const [checking, setChecking] = useState(false);
  const fileRequest = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [complete, setComplete] = useState(false);
  const [support, setSupport] = useState('unspecified');
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpUsed, setHelpUsed] = useState(false);
  const { reportStep, correct, clearCorrection } = useJobCard();

  const instruction = complete ? I.complete
    : activeTab === 'mail' ? messageOpen ? I.message : I.inbox
    : !savedName ? section === 'profile' ? I.name : I.home
    : section === 'profile' ? I.name
    : !attachment ? section !== 'documents' ? I.documents : selectedFile ? I.upload : downloadStarted ? I.choose : I.download
    : section === 'review' ? I.submit : I.review;
  const help = activeTab === 'mail' ? HELP.email : !savedName || section === 'profile' ? HELP.profile
    : section === 'documents' && !attachment ? downloadStarted ? HELP.upload : HELP.download : HELP.review;
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    if (!started) return;
    reportStep({ id: 'onboarding-pilot', line: instruction, stepIndex: complete ? 3 : attachment ? 2 : savedName ? 1 : 0, stepCount: 4, canShowMe: false, showMeActive: false });
    return () => reportStep(null, 'onboarding-pilot');
  }, [started, instruction, complete, attachment, savedName, reportStep]);
  useEffect(() => {
    if (!started || complete) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [started, complete]);
  const navigate = (next: Section) => { clearCorrection(); setHelpOpen(false); setSection(next); };
  async function chooseFile(file?: File) {
    if (!file) return;
    const request = ++fileRequest.current;
    clearCorrection(); setSelectedFile(''); setAttachment(''); setChecking(true);
    try {
      if (file.size > 4096 || !/\.txt$/i.test(file.name)) {
        if (fileInput.current) fileInput.current.value = '';
        correct(t(C.documentError)); return;
      }
      const text = await file.text();
      if (request !== fileRequest.current) return;
      if (!validPracticeFile(file.name, file.size, text)) { if (fileInput.current) fileInput.current.value = '';
        correct(t(C.documentError)); return; }
      setSelectedFile(file.name);
    } catch {
      if (request === fileRequest.current) {
        if (fileInput.current) fileInput.current.value = '';
        correct(t(C.fileError));
      }
    } finally {
      if (request === fileRequest.current) setChecking(false);
    }
  }
  function saveProfile() {
    if (!validProfileName(name)) { correct(t(C.nameError)); return; }
    setSavedName(name.trim()); navigate('home');
  }
  function upload() {
    if (!selectedFile || checking) { correct(t(C.noFileError)); return; }
    setAttachment(selectedFile); setSelectedFile(''); clearCorrection(); setHelpOpen(false);
  }
  function submit() {
    if (!savedName) { correct(t(C.profileError)); return; }
    if (!attachment) { correct(t(C.missingDocument)); return; }
    clearCorrection(); setHelpOpen(false); setComplete(true);
  }
  const supportCopy = support === 'alone' ? C.alone : support === 'together' ? C.together : C.unspecified;
  const record = <div className={shared.work}>
    <p className={shared.eyebrow}>{t(C.brand)}</p>
    <h1>{t(C.record)}</h1><h2>{t(C.title)}</h2>
    <dl className={styles.details}><dt>{t(C.name)}</dt><dd>{savedName}</dd><dt>{t(C.document)}</dt><dd>{attachment}</dd></dl>
    <p>{t(C.evidence)}</p>
    <p>{t(C.helpUsed)}: {t(helpUsed ? C.yes : C.no)}</p>
    <p>{t(C.support)}: {t(supportCopy)}</p>
    <p className={styles.recordNote}>{t(C.limits)}</p>
  </div>;
  function downloadRecord() {
    const text = [t(C.brand), t(C.title), `${t(C.name)}: ${savedName}`, `${t(C.document)}: ${attachment}`, t(C.evidence), `${t(C.helpUsed)}: ${t(helpUsed ? C.yes : C.no)}`, `${t(C.support)}: ${t(supportCopy)}`, t(C.limits)].join('\n\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'onboarding-practice-record.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const card = <PracticeJobCard lang={lang} help={helpOpen ? help : undefined}>
    {!complete && <button aria-expanded={helpOpen} onClick={() => { setHelpOpen(!helpOpen); setHelpUsed(true); }}>{t(C.help)}</button>}
    {complete && <><button className={shared.primary} onClick={() => window.print()}>{t(C.print)}</button><button onClick={downloadRecord}>{t(C.downloadRecord)}</button><Link href={`/lessons?lang=${lang}`}>{t(C.library)}</Link></>}
    <button className={shared.quiet} onClick={() => { if (window.confirm(t(C.clear))) restart(); }}>{t(C.again)}</button>
  </PracticeJobCard>;
  const mail = <div className={styles.mail}>
    <header className={styles.mailHeader}><strong>WorkMail</strong><span>{t(C.simulation)}</span></header>
    <div className={styles.mailLayout}>
      <nav aria-label={t(C.mail)}><button onClick={() => { setMessageOpen(false); clearCorrection(); }}><Inbox size={18}/>{t(C.inbox)}</button></nav>
      <div className={styles.messagePane}>
        {!messageOpen ? <><h1>{t(C.inbox)}</h1><button className={styles.messageRow} onClick={() => { setMessageOpen(true); clearCorrection(); setHelpOpen(false); }}><span className={styles.avatar} aria-hidden>PT</span><span><strong>{t(C.sender)}</strong><span>{t(C.subject)}</span></span></button></>
          : <article><h1>{t(C.subject)}</h1><p className={styles.sender}>{t(C.sender)} &lt;people@example.com&gt;</p><h2>{t(C.greeting)}</h2><p>{t(C.welcome)}</p><p>{t(C.request)}</p><a href="#employee-portal" className={styles.portalLink} onClick={event => { event.preventDefault(); setPortalOpen(true); setActiveTab('portal'); setHelpOpen(false); clearCorrection(); }}>{t(C.portalLink)} →</a></article>}
      </div>
    </div>
  </div>;
  const navItems: Section[] = ['home', 'profile', 'documents', 'review'];
  const portal = <div className={styles.portal}>
    <header className={styles.portalHeader}><UserRound size={25}/><strong>{t(C.portal)}</strong><span>{savedName}</span></header>
    {complete ? <div className={styles.portalBody}><p className={styles.receipt}><Check size={24}/>{t(C.confirmation)}</p><p>{t(C.receipt)}</p>{record}</div> : <>
      <nav className={styles.portalNav} aria-label={t(C.portal)}>{navItems.map(item => <button key={item} aria-current={section === item ? 'page' : undefined} onClick={() => navigate(item)}>{t(C[item])}</button>)}</nav>
      <div className={styles.portalBody}>
        {section === 'home' && <><h1>{t(C.welcomePortal)}</h1><h2>{t(C.checklist)}</h2><div className={styles.checklist}>
          <button onClick={() => navigate('profile')}><UserRound/><span>{t(C.profile)}</span><small>{t(savedName ? C.saved : C.pending)}</small></button>
          <button onClick={() => navigate('documents')}><Paperclip/><span>{t(C.documents)}</span><small>{t(attachment ? C.attached : C.pending)}</small></button>
          <button onClick={() => navigate('review')}><Check/><span>{t(C.review)}</span></button>
        </div></>}
        {section === 'profile' && <form onSubmit={event => { event.preventDefault(); saveProfile(); }} noValidate>
          <h1>{t(C.profile)}</h1><label>{t(C.name)}<input autoComplete="off" maxLength={60} value={name} onChange={event => setName(event.target.value)} aria-describedby="onboarding-name-hint" /></label><p id="onboarding-name-hint" className={styles.hint}>{t(C.nameHint)}</p><button className={styles.primary} type="submit">{t(C.save)}</button>
        </form>}
        {section === 'documents' && <><h1>{t(C.documents)}</h1><div className={styles.sourceFile}><FileText size={30}/><div><strong>{t(C.document)}</strong><p>{t(C.format)}</p><a href={`/lesson-files/onboarding/${PRACTICE_FILES[lang].name}`} download onClick={() => { setDownloadStarted(true); setHelpOpen(false); clearCorrection(); }}>{t(C.download)}</a></div></div>
          <div className={styles.uploadArea}><label htmlFor="onboarding-file">{t(C.fileLabel)}</label><input ref={fileInput} id="onboarding-file" type="file" accept=".txt,text/plain" onChange={event => { void chooseFile(event.target.files?.[0]); }} />
            <p role="status">{checking ? t(C.reading) : selectedFile ? `${t(C.selected)}: ${selectedFile}` : attachment ? `${t(C.attached)}: ${attachment}` : t(C.noFile)}</p>
            {!attachment && <button className={styles.primary} disabled={checking} onClick={upload}>{t(C.upload)}</button>}
          </div>
          {attachment && <div className={styles.attached}><Check size={20}/><span>{t(C.attached)}: {attachment}</span><button onClick={() => { setAttachment(''); setSelectedFile(''); if (fileInput.current) fileInput.current.value = ''; clearCorrection(); }}>{t(C.remove)}</button></div>}
        </>}
        {section === 'review' && <><h1>{t(C.review)}</h1><dl className={styles.details}><dt>{t(C.name)}</dt><dd>{savedName || t(C.pending)}</dd><dt>{t(C.document)}</dt><dd>{attachment || t(C.pending)}</dd></dl>
          <label>{t(C.support)}<select value={support} onChange={event => setSupport(event.target.value)}><option value="unspecified">{t(C.unspecified)}</option><option value="alone">{t(C.alone)}</option><option value="together">{t(C.together)}</option></select></label>
          <button className={styles.primary} onClick={submit}>{t(C.submit)}</button>
        </>}
      </div>
    </>}
  </div>;
  return <main className={shared.pilot} lang={lang}>
    <header className={shared.header}><strong>{t(C.brand)}</strong>{!started && <button onClick={() => setLang(lang === 'en' ? 'es' : 'en')}>{lang === 'en' ? 'Español' : 'English'}</button>}<span>{t(C.simulation)}</span></header>
    {!started ? <div className={shared.welcome}>
      <p className={shared.eyebrow}>{t(C.beginner)}</p><h1>{t(C.title)}</h1><p className={shared.intro}>{t(C.description)}</p><p>{t(C.time)}</p>
      <div className={shared.actions}><button className={shared.primary} onClick={() => setStarted(true)}>{t(C.start)} →</button></div><p className={shared.privacy}>{t(C.privacy)}</p><Link href={`/lessons?lang=${lang}`}>{t(C.library)}</Link>
    </div> : <Desktop practice={{ lang, card, activeTab, onTab: key => { setActiveTab(key); clearCorrection(); setHelpOpen(false); }, printContent: complete ? record : undefined,
      tabs: [ { key: 'mail', label: C.mail, address: 'mail.practice / inbox', content: mail }, ...(portalOpen ? [{ key: 'portal', label: C.portal, address: 'people.practice / onboarding', content: portal }] : []) ],
    }} />}
  </main>;
}
