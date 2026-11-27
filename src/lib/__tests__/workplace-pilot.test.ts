import { describe, expect, it } from 'vitest';
import { COPY, KEYBOARD, SUPPLIES, correctOrder, correctKeyboard, emailReady, orderValue } from '../tasks/workplace-pilot/content';

describe('workplace pilot evidence boundaries', () => {
  it('requires actual replenishment quantities, not stock, target or blank coercion', () => {
    SUPPLIES.forEach((item, i) => {
      expect(correctOrder(String(item.target - item.stock), i)).toBe(true);
      for (const wrong of ['', ' ', '-1', '4.5', '5e0', String(item.stock), String(item.target)]) {
        if (Number(wrong) !== item.target - item.stock) expect(correctOrder(wrong, i)).toBe(false);
      }
    });
    expect(correctOrder(' 05 ', 0)).toBe(true);
    expect(correctOrder('5 boxes', 0)).toBe(false);
  });
  it('supports the visible stock subtraction without evaluating arbitrary formulas', () => {
    expect(correctOrder('=C2-B2', 0)).toBe(true);
    expect(correctOrder('= c3 - b3 ', 1)).toBe(true);
    expect(correctOrder('=C2-B2', 1)).toBe(false);
    expect(Number.isNaN(orderValue('=fetch("example.com")', 0))).toBe(true);
  });
  it('checks capitalization, correction and line breaks in either language', () => {
    for (const lang of ['en', 'es'] as const) KEYBOARD.forEach((exercise, i) => {
      expect(correctKeyboard(exercise.target[lang], i, lang)).toBe(true);
      expect(correctKeyboard(exercise.target[lang].toLowerCase(), i, lang)).toBe(false);
    });
    expect(correctKeyboard('Hello. Thank you.', 3, 'en')).toBe(false);
    expect(correctKeyboard('Hello.\r\nThank you.', 3, 'en')).toBe(true);
    expect(correctKeyboard('Helllo.', 2, 'en')).toBe(false);
  });
  it('requires a draft without pretending to assess writing quality', () => {
    expect(emailReady('Order', '   ')).toBe(false);
    expect(emailReady('', 'Please send supplies.')).toBe(false);
    expect(emailReady('Pedido', 'Necesitamos suministros.')).toBe(true);
  });
  it('provides both languages for pilot copy', () => {
    for (const value of Object.values(COPY)) {
      expect(value.en.trim()).not.toBe(''); expect(value.es.trim()).not.toBe('');
    }
  });
});
