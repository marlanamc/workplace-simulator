'use client';
import { useState } from 'react';
import { COPY } from '@/lib/tasks/workplace-pilot/content';
import type { Lang } from '@/lib/task-types';
import styles from './computer.module.css';

export default function PilotMail({ lang, recipient, subject, message, onRecipient, onSubject, onMessage, onSend, sent, onCompose }: {
  lang: Lang; recipient: string; subject: string; message: string;
  onRecipient: (value: string) => void; onSubject: (value: string) => void; onMessage: (value: string) => void;
  onSend: () => void; sent: boolean; onCompose: (open: boolean) => void;
}) {
  const [folder, setFolder] = useState<'inbox' | 'draft' | 'sent'>('inbox');
  const l = (en: string, es: string) => ({ en, es })[lang];
  const current = sent && folder === 'draft' ? 'sent' : folder;
  return <div className={styles.mail}>
    <div className={styles.mailHeader}><strong>WorkMail</strong><span>{l('Practice account', 'Cuenta de práctica')}</span></div>
    <div className={styles.mailLayout}>
      <nav className={styles.mailNav} aria-label={l('Mail folders', 'Carpetas de correo')}>
        {!sent && <button className={styles.composeButton} onClick={() => { setFolder('draft'); onCompose(true); }}>{l('Compose', 'Redactar')}</button>}
        <button aria-pressed={current === 'inbox'} onClick={() => { setFolder('inbox'); onCompose(false); }}>{l('Inbox', 'Recibidos')}</button>
        <button aria-pressed={current === 'draft'} onClick={() => { setFolder('draft'); onCompose(true); }}>{l('Drafts', 'Borradores')}{subject || message ? ' (1)' : ''}</button>
        <button aria-pressed={current === 'sent'} onClick={() => { setFolder('sent'); onCompose(false); }}>{l('Sent', 'Enviados')}{sent ? ' (1)' : ''}</button>
      </nav>
      <div className={styles.mailMain}>
        {current === 'draft' && !sent ? <>
          <h2>{l('New message', 'Mensaje nuevo')}</h2>
          <label>{COPY.to[lang]}<input value={recipient} autoComplete="off" spellCheck={false} onChange={e => onRecipient(e.target.value)} /></label>
          <label>{COPY.subject[lang]}<input value={subject} maxLength={160} onChange={e => onSubject(e.target.value)} /></label>
          <label>{COPY.message[lang]}<textarea value={message} maxLength={4000} onChange={e => onMessage(e.target.value)} /></label>
          <button className={styles.send} onClick={onSend}>{l('Send', 'Enviar')}</button>
        </> : current === 'sent' && sent ? <><h2>{subject}</h2><p>{COPY.to[lang]}: {recipient}</p><p style={{whiteSpace:'pre-wrap'}}>{message}</p></> : <><h2>{current === 'inbox' ? l('Inbox', 'Recibidos') : l('Sent', 'Enviados')}</h2><p>{l('No messages', 'No hay mensajes')}</p></>}
      </div>
    </div>
  </div>;
}
