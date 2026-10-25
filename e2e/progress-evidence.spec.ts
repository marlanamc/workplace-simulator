import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

let bundle: string;
test.beforeAll(async () => {
  const actions = ['completeTask', 'awardCertificate', 'persistBridgePath', 'persistCourseRoute', 'recordWritingSubmission', 'recordOpeningReply', 'markMyFeedbackSeen', 'restartLevelProgress', 'syncSkillRun', 'saveMyLang'];
  const result = await build({
    stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
      import { createRoot } from 'react-dom/client';
      import { ProgressProvider, useProgress } from './src/lib/progress-context';
      import { useNudge } from './src/lib/use-nudge';
      import StorageRecoveryNotice from './src/components/task/StorageRecoveryNotice';
      import { useTaskDraft } from './src/lib/use-task-draft';
      function Probe() {
        const p = useProgress(); const {say, nudge} = useNudge();
        const [bullets, setBullets] = useTaskDraft('resume-build', 'bullets', ['']);
        return <><button onClick={()=>say('Correction')}>Wrong attempt</button><button onClick={()=>say('Help used')}>Help</button>
          <StorageRecoveryNotice lang={p.lang} /><output data-testid="save-error">{String(p.saveError)}</output><span>{typeof nudge === 'object' ? nudge.body : nudge}</span>
          <button onClick={()=>p.markComplete('enrollment')}>Finish</button>
          <button onClick={()=>p.recordSkillRun('enrollment',{clean:true})}>Observed clean</button>
          <button onClick={()=>p.recordSkillRun('enrollment',{clean:false})}>Observed miss</button>
          <button onClick={()=>p.retrySave()}>Retry</button>
          <button onClick={()=>setBullets(['Saved bullet'])}>Edit draft</button>
          <output data-testid="bullets">{bullets.map(value=>value.trim()).join(',')}</output>
          <output data-testid="rung">{JSON.stringify(p.rungMap.enrollment)}</output>
          <output data-testid="completed">{p.completedTaskKeys.join(',')}</output></>;
      }
      createRoot(document.getElementById('root')).render(<ProgressProvider learnerId="owner" displayName="Test" initialCompletedTaskKeys={[]} initialCertificateTrackKeys={[]}
        initialRungs={{enrollment:{rung:2,cleanRunStreak:1,missStreak:0,lastPracticedAt:new Date().toISOString()}}}><Probe /></ProgressProvider>);` },
    jsx: 'automatic', bundle: true, write: false, platform: 'browser', format: 'iife', define: { 'process.env.NODE_ENV': '"test"' },
    plugins: [{ name: 'actions', setup(builder) {
      builder.onResolve({ filter: /(?:@\/app\/actions|\.\.\/app\/actions)$/ }, () => ({ path: 'actions', namespace: 'fixture' }));
      builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: actions.map(name => `export async function ${name}(...args){if("${name}"==="syncSkillRun"){window.skillSaves??=[];window.skillSaves.push(args);} if(window.failSave) throw new Error("offline"); return {ok:true}}`).join('\n') }));
    } }],
  });
  bundle = result.outputFiles[0].text;
});
test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error; });
  await page.route('http://progress.test/**', route => route.fulfill(new URL(route.request().url()).pathname === '/fixture.js'
    ? { contentType: 'application/javascript; charset=utf-8', body: bundle }
    : { contentType: 'text/html; charset=utf-8', body: '<meta charset="utf-8"><div id="root"></div><script src="/fixture.js"></script>' }));
  await page.goto('http://progress.test/');
});
test('completion after help and corrections earns credit without inventing clean evidence', async ({ page }) => {
  await page.getByRole('button', { name: 'Wrong attempt' }).click();
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByTestId('completed')).toHaveText('enrollment');
  await expect(page.getByTestId('rung')).toContainText('"rung":2');
  await expect(page.getByTestId('rung')).toContainText('"cleanRunStreak":1');
});
test('explicit observed performance still changes support', async ({ page }) => {
  await page.getByRole('button', { name: 'Observed miss' }).click();
  await expect(page.getByTestId('rung')).toContainText('"cleanRunStreak":0');
  await page.getByRole('button', { name: 'Observed clean' }).click();
  await expect(page.getByTestId('rung')).toContainText('"rung":2');
  await page.getByRole('button', { name: 'Observed clean' }).click();
  await expect(page.getByTestId('rung')).toContainText('"rung":3');
});

test('corrupt caches recover safely and valid edits survive reload', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('workplace:pending-saves:owner', '{}');
    localStorage.setItem('ws-task-draft:owner:resume-build:bullets', '{"value":[null]}');
    localStorage.setItem('ws-story-flags:owner', '{"bad":{}}');
    localStorage.setItem('ws-rungs:owner', '{"tour":{"rung":"broken"}}');
  });
  await page.reload();
  await expect(page.getByTestId('bullets')).toHaveText('');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await page.getByRole('button', { name: 'Edit draft', exact: true }).click();
  await page.reload();
  await expect(page.getByTestId('bullets')).toHaveText('Saved bullet');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByTestId('completed')).toHaveText('enrollment');
});

test('blocked local storage and a failed server save keep a truthful recovery notice', async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(window, 'failSave', {value:true, writable:true});
    Storage.prototype.setItem = () => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
  });
  await page.getByRole('button', {name:'Edit draft', exact:true}).click();
  await expect(page.getByTestId('storage-recovery')).toContainText('only in this tab');
  await page.getByRole('button', {name:'Finish', exact:true}).click();
  await expect(page.getByTestId('save-error')).toHaveText('true');
  await expect(page.getByTestId('completed')).toHaveText('');
  await expect(page.getByTestId('bullets')).toHaveText('Saved bullet');
  await page.evaluate(() => { Object.defineProperty(window, 'failSave', {value:false}); });
  await page.getByRole('button', {name:'Retry', exact:true}).click();
  await expect(page.getByTestId('save-error')).toHaveText('false');
  await expect(page.getByTestId('completed')).toHaveText('enrollment');
});

test('failed skill sync survives reload and retries the newer cached state', async ({page}) => {
  await page.evaluate(() => Object.defineProperty(window,'failSave',{value:true}));
  await page.getByRole('button',{name:'Observed clean',exact:true}).click();
  await expect(page.getByTestId('rung')).toContainText('"rung":3');
  await expect(page.getByTestId('save-error')).toHaveText('true');
  // The fixture's server timestamp is generated at mount. Make the cached event
  // newer to model the stale server snapshot returned after an offline save.
  await page.evaluate(() => {
    const cache = JSON.parse(localStorage.getItem('ws-rungs:owner')!);
    cache.enrollment.lastPracticedAt = new Date(Date.now()+1000).toISOString();
    localStorage.setItem('ws-rungs:owner', JSON.stringify(cache));
  });
  await page.reload();
  await expect(page.getByTestId('rung')).toContainText('"rung":3');
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'skillSaves')?.length)).toBe(1);
  await expect(page.getByTestId('save-error')).toHaveText('false');
});
