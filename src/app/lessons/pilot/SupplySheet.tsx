'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { SheetsFrame } from '@/components/task/SheetsFrame';
import { COPY, SUPPLIES, orderValue } from '@/lib/tasks/workplace-pilot/content';
import type { Lang } from '@/lib/task-types';
import styles from './computer.module.css';

const COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F'];
/** Uses the original Sheets chrome, with cell selection, formula editing and keyboard navigation. */
export default function SupplySheet({ lang, orders, onChange }: {
  lang: Lang; orders: string[]; onChange: (index: number, value: string) => void;
}) {
  const [selected, setSelected] = useState('A1');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const grid = useRef<HTMLTableElement>(null);
  const row = Number(selected.slice(1));
  const editable = selected.startsWith('D') && row >= 2 && row <= 4;
  const total = orders.reduce((sum, value, i) => sum + orderValue(value, i), 0);
  function valueAt(cell: string, formula = false): string {
    const column = cell[0], n = Number(cell.slice(1));
    if (n === 1) return ({ A: COPY.item[lang], B: COPY.have[lang], C: COPY.need[lang], D: COPY.order[lang] } as Record<string, string>)[column] ?? '';
    const item = SUPPLIES[n - 2];
    if (item) {
      if (column === 'A') return item.name[lang];
      if (column === 'B') return String(item.stock);
      if (column === 'C') return String(item.target);
      if (column === 'D') {
        const raw = orders[n - 2];
        return formula || !raw.startsWith('=') ? raw : Number.isFinite(orderValue(raw, n - 2)) ? String(orderValue(raw, n - 2)) : '#ERROR!';
      }
    }
    if (n === 5 && column === 'C') return 'Total';
    if (n === 5 && column === 'D') return formula ? '=SUM(D2:D4)' : Number.isFinite(total) ? String(total) : '#VALUE!';
    return '';
  }
  function select(cell: string, focus = false) {
    setSelected(cell); setEditing(null);
    if (focus) requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-cell="${cell}"]`)?.focus());
  }
  function commit() {
    if (editable) onChange(row - 2, draft);
    setEditing(null);
  }
  function navigate(event: KeyboardEvent, cell: string) {
    const n = Number(cell.slice(1)), c = COLUMNS.indexOf(cell[0]);
    if (event.key === 'Tab') {
      if (event.shiftKey && cell === 'A1' || !event.shiftKey && cell === 'F18') return;
      event.preventDefault();
      const index = (n - 1) * COLUMNS.length + c + (event.shiftKey ? -1 : 1);
      select(`${COLUMNS[index % COLUMNS.length]}${Math.floor(index / COLUMNS.length) + 1}`, true);
      return;
    }
    const next = event.key === 'ArrowDown' || event.key === 'Enter' ? `${cell[0]}${Math.min(18, n + 1)}` : event.key === 'ArrowUp' ? `${cell[0]}${Math.max(1, n - 1)}` : event.key === 'ArrowRight' || event.key === 'Tab' && !event.shiftKey ? `${COLUMNS[Math.min(5, c + 1)]}${n}` : event.key === 'ArrowLeft' || event.key === 'Tab' && event.shiftKey ? `${COLUMNS[Math.max(0, c - 1)]}${n}` : null;
    if (next) { event.preventDefault(); select(next, true); }
    else if (cell.startsWith('D') && n >= 2 && n <= 4 && (event.key.length === 1 && !event.ctrlKey && !event.metaKey || event.key === 'Backspace' || event.key === 'Delete' || event.key === 'F2')) {
      event.preventDefault(); setDraft(event.key === 'F2' ? orders[n - 2] : event.key.length === 1 ? event.key : ''); setEditing(cell);
    }
  }
  return <div className={styles.sheets}>
    <SheetsFrame fileName={COPY.title[lang]}>
      <div className={styles.toolbar} aria-hidden="true"><span>100%</span><span>Arial</span><span>11</span><b>B</b><i>I</i><span>≡</span><span>Σ</span></div>
      <div className={styles.formula}><output aria-label={lang === 'en' ? 'Selected cell' : 'Celda seleccionada'}>{selected}</output><span aria-hidden>fx</span><input aria-label={lang === 'en' ? 'Formula bar' : 'Barra de fórmulas'} value={editing === 'formula' ? draft : valueAt(selected, true)} readOnly={!editable} onFocus={() => { if (editable) { setDraft(valueAt(selected, true)); setEditing('formula'); } }} onChange={e => setDraft(e.target.value)} onBlur={() => { if (editing === 'formula') commit(); }} onKeyDown={e => { if (e.key === 'Enter') { commit(); select(selected, true); } if (e.key === 'Escape') select(selected, true); }} /></div>
      <div className={styles.gridScroll}><table ref={grid} className={styles.grid} aria-label={COPY.sheet[lang]}><colgroup><col style={{width:36}}/><col style={{width:190}}/>{COLUMNS.slice(1).map(c => <col key={c} style={{width:130}}/>)}</colgroup><thead><tr><th/>{COLUMNS.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{Array.from({length:18}, (_, i) => i + 1).map(n => <tr key={n}><th scope="row">{n}</th>{COLUMNS.map(c => {
        const cell = `${c}${n}`;
        return <td key={c} className={`${selected === cell ? styles.selected : ''} ${n === 1 || n === 5 ? styles.headingCell : ''}`}>
          {editing === cell ? <input autoFocus aria-label={cell} value={draft} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Tab') { commit(); navigate(e, cell); } if (e.key === 'Escape') { e.preventDefault(); select(cell, true); } }} /> : <button type="button" data-cell={cell} tabIndex={selected === cell ? 0 : -1} aria-label={`${cell}${valueAt(cell) ? ': ' + valueAt(cell) : ''}`} onClick={() => select(cell)} onDoubleClick={() => { if (c === 'D' && n >= 2 && n <= 4) { setDraft(orders[n - 2]); setEditing(cell); } }} onKeyDown={e => navigate(e, cell)}>{valueAt(cell)}</button>}
        </td>;
      })}</tr>)}</tbody></table></div>
      <div className={styles.sheetTabs}><span aria-hidden>☷</span><span>{lang === 'en' ? 'Supply order' : 'Pedido de suministros'}</span></div>
    </SheetsFrame>
  </div>;
}
