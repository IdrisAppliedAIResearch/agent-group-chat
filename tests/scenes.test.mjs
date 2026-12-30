// Draws every scene of the sample data on a phone and on a desktop: no error on the page, nothing wider than the screen.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { build, preview } from 'vite';

const run = promisify(execFile), root = path.resolve(import.meta.dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'scenes-'));
await build({ root, logLevel: 'error', build: { outDir: path.join(out, 'dist'), emptyOutDir: true } });
const server = await preview({ root, build: { outDir: path.join(out, 'dist') }, preview: { port: 4192, host: '127.0.0.1' } });
after(async () => { await server.close(); fs.rmSync(out, { recursive: true, force: true, maxRetries: 5 }); });

const mock = fs.readFileSync(path.join(root, 'qa/mock.js'), 'utf8');
const start = mock.indexOf('const SCENES = {'), scenes = [...mock.slice(start, mock.indexOf('\n};', start)).matchAll(/^ {2}(\w+): \{/gm)].map(([, name]) => name);
const visit = async (scene, js, query = '') => assert.match((await run(process.execPath, ['qa/shots.mjs', out, `visit=360x740:mobile:const must=(ok,what)=>{if(!ok)throw new Error(what)};const at=label=>document.querySelector('[aria-label="'+label+'"]');${js}`],
  { cwd: root, env: { ...process.env, SCENE: scene, SHOT_URL: server.resolvedUrls.local[0] + query } })).stdout, /no page errors/);
test('a link opens its chat, once, and going back leads to the list', () => visit('busy',
  "const chat='Conversation Duplicate finder tool';must(at(chat),'not open');must(!location.search,'the address still names it');history.back();await sleep(500);must(!at(chat),'still open')", '?chat=c1'));
test('a link to a chat that is gone leads to the list', () => visit('busy', "must(!document.querySelector('[aria-label^=\"Conversation \"]')&&document.body.textContent.includes('Backup comparison'),'no list')", '?chat=gone'));
test('both agents can ask at once, and an answer goes to the one that asked', () => visit('both',
  "await open('Duplicate finder');await sleep(700);const [desktop,laptop]=['desktop','laptop'].map(name=>()=>at('The '+name+' needs your permission'));must(desktop()&&laptop(),'not both');must(desktop().textContent.includes('1/2'),'no number');"
  + "[...laptop().querySelectorAll('button')].find(button=>button.textContent==='Allow').click();await sleep(700);must(!laptop()&&desktop(),'the wrong one is gone');must(JSON.stringify(calls).includes('approvals/a3'),'sent to nobody')"));
test('an answer that does not get through says why', () => visit('laptop', "await open('Duplicate finder');await sleep(700);await press('Allow');must(document.querySelector('[role=alert]')?.textContent.includes('did not answer'),'no reason')"));
test('in the chat with Claude alone, words go out as they are, and there is nobody to choose', () => visit('claude',
  "must(!at('Who should answer'),'devices to choose');must(document.body.textContent.includes('typing…'),'not at work');await type('@laptop is it done?');await press('Send message');await sleep(300);must(calls.some(call=>call.includes('\"text\":\"@laptop is it done?\"')),'sent as something else')", '?chat=c1'));
test('Claude is away, and the chat says that it reads later', () => visit('claudeAway', "must(document.body.textContent.includes('Claude is away and will read this when back.'),'not a word')", '?chat=c1'));
test('an appointment is handed over to the phone, and its source can be read', () => visit('entries',
  "[...document.querySelectorAll('button')].find(button=>button.ariaLabel?.startsWith('dentist.ics')).click();await sleep(500);const link=[...document.querySelectorAll('a')].find(link=>link.textContent==='Add to calendar');must(link?.getAttribute('href').endsWith('/api/files/m2/0'),'no way into the calendar');await press('Show source');must(document.body.textContent.includes('SUMMARY:Dentist'),'no source')", '?chat=c1'));
test('the sample data has scenes', () => assert.ok(scenes.length > 10));
describe('every scene', { concurrency: 4 }, () => {
  for (const scene of [...scenes, 'login', 'down']) {
    const title = scene.startsWith('claude') ? 'Claude' : 'finder', chat = ['first', 'login', 'down'].includes(scene) ? '' : `:document.querySelector('[aria-label*="${title}"]')?.click();await sleep(600)`;
    test(scene, async () => {
      const look = async () => (await run(process.execPath, ['qa/shots.mjs', out, `${scene}-phone=360x740:mobile${chat}`, `${scene}-desktop=1440x900:desktop${chat}`],
        { cwd: root, env: { ...process.env, SCENE: scene, SHOT_URL: server.resolvedUrls.local[0] } })).stdout;
      let stdout = await look();
      if (stdout.includes('OVERFLOWS')) stdout = await look();      // once in many hundred, the page was still settling
      assert.match(stdout, /-phone fits/); assert.match(stdout, /-desktop fits/); assert.match(stdout, /no page errors/);
    });
  }
});
