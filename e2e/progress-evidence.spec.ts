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
      function Probe() {
        const p = useProgress(); const {say, nudge} = useNudge();
        return <><button onClick={()=>say('Correction')}>Wrong attempt</button><button onClick={()=>say('Help used')}>Help</button>
          <span>{typeof nudge === 'object' ? nudge.body : nudge}</span>
          <button onClick={()=>p.markComplete('enrollment')}>Finish</button>
          <button onClick={()=>p.recordSkillRun('enrollment',{clean:true})}>Observed clean</button>
          <button onClick={()=>p.recordSkillRun('enrollment',{clean:false})}>Observed miss</button>
          <output data-testid="rung">{JSON.stringify(p.rungMap.enrollment)}</output>
          <output data-testid="completed">{p.completedTaskKeys.join(',')}</output></>;
      }
      createRoot(document.getElementById('root')).render(<ProgressProvider learnerId="owner" displayName="Test" initialCompletedTaskKeys={[]} initialCertificateTrackKeys={[]}
        initialRungs={{enrollment:{rung:2,cleanRunStreak:1,missStreak:0,lastPracticedAt:new Date().toISOString()}}}><Probe /></ProgressProvider>);` },
    jsx: 'automatic', bundle: true, write: false, platform: 'browser', format: 'iife', define: { 'process.env.NODE_ENV': '"test"' },
    plugins: [{ name: 'actions', setup(builder) {
      builder.onResolve({ filter: /(?:@\/app\/actions|\.\.\/app\/actions)$/ }, () => ({ path: 'actions', namespace: 'fixture' }));
      builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: actions.map(name => `export async function ${name}(){return {ok:true}}`).join('\n') }));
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
