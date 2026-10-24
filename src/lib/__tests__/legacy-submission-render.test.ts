import { expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('@/app/teacher/NoteForm', () => ({ default: () => null }));
import SubmissionCard from '@/app/teacher/SubmissionCard';
it('renders a malformed legacy submission without crashing the surrounding teacher view', () => {
  const html = renderToStaticMarkup(createElement(SubmissionCard, { actorId: 'teacher', submission: { id: 'id', taskKey: 'enrollment', content: { lang: 'en', fields: {} }, submittedAt: '2026-10-24', teacherNote: null, seenAt: null } }));
  expect(html).toContain('could not be read');
});
