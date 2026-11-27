import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ONBOARDING, INSTRUCTIONS, HELP, PRACTICE_FILES, validPracticeFile, validProfileName } from '../tasks/onboarding-pilot/content';

describe('beginner onboarding practice', () => {
  it('accepts real first names and nicknames without demanding a fictional identity', () => {
    for (const name of ['Ana María', '李', "O’Neil", '  Sam  ']) expect(validProfileName(name)).toBe(true);
    for (const name of ['', '   ', 'a'.repeat(61)]) expect(validProfileName(name)).toBe(false);
  });
  it('accepts either supplied practice file, including OS line-ending changes and renamed copies', () => {
    for (const file of Object.values(PRACTICE_FILES)) {
      const actual = readFileSync(`public/lesson-files/onboarding/${file.name}`, 'utf8');
      expect(actual).toBe(file.text);
      expect(validPracticeFile(file.name, Buffer.byteLength(actual), actual)).toBe(true);
      expect(validPracticeFile('orientation (1).TXT', 400, actual.replace(/\n/g, '\r\n'))).toBe(true);
    }
  });
  it('rejects a convincing filename with wrong contents, oversized files and other formats', () => {
    const file = PRACTICE_FILES.en;
    expect(validPracticeFile(file.name, 50, 'A personal document')).toBe(false);
    expect(validPracticeFile(file.name, 0, file.text)).toBe(false);
    expect(validPracticeFile(file.name, 4097, file.text)).toBe(false);
    expect(validPracticeFile('orientation.pdf', 200, file.text)).toBe(false);
    expect(validPracticeFile(file.name, 300, file.text + 'Extra personal information')).toBe(false);
  });
  it('provides both languages for instructions, help and portal labels', () => {
    for (const item of [...Object.values(ONBOARDING), ...Object.values(INSTRUCTIONS), ...Object.values(HELP)]) {
      expect(item.en.trim()).not.toBe(''); expect(item.es.trim()).not.toBe('');
    }
  });
});
