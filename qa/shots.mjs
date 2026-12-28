// Screenshots of the chat app with sample data. Leaves nothing behind but the pictures.
//   node qa/shots.mjs <outdir> <name>=<W>x<H>[:mobile][:<js to run first>] ...    mobile: sharp, and a touch screen
// Env: SHOT_URL (default the vite preview on 4177), SCENE (a key of qa/mock.js SCENES, default "busy").
// Helpers for the js part: open(title), press(labelOrText), type(text), sleep(ms). Return a string to print it.
// window.calls lists the requests that would have changed something.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { findChrome } from './chrome.mjs';
const [,, out, ...jobs] = process.argv; fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chat-shots-'));
// Chrome's own temp files go in the profile, so they are deleted with it.
const temp = path.join(profile, 'temp'); fs.mkdirSync(temp);
const url = process.env.SHOT_URL ?? 'http://127.0.0.1:4177/group/';
const mock = `const SCENE=${JSON.stringify(process.env.SCENE ?? 'busy')};${fs.readFileSync(new URL('./mock.js', import.meta.url), 'utf8')}`;
const chrome = spawn(findChrome(), ['--headless=new', '--no-first-run', '--disable-component-update', '--remote-debugging-pipe', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], env: { ...process.env, TEMP: temp, TMP: temp } });
let id = 0, buffer = ''; const waiting = new Map(), problems = [];
chrome.stdio[4].on('data', data => { buffer += data; let at; while ((at = buffer.indexOf('\0')) >= 0) { const m = JSON.parse(buffer.slice(0, at)); buffer = buffer.slice(at + 1);
  if (m.id) { const [yes, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : yes(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') problems.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error ' + m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300)); } });
const send = (method, params = {}, sessionId) => new Promise((yes, no) => { waiting.set(++id, [yes, no]); chrome.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0'); });
const sleep = ms => new Promise(done => setTimeout(done, ms));
const HELPERS = `const sleep=ms=>new Promise(r=>setTimeout(r,ms));const press=async l=>{const e=document.querySelector('[aria-label="'+l+'"]')??[...document.querySelectorAll('button,[role=radio],[role=menuitem]')].find(b=>b.textContent.trim()===l);if(!e)throw new Error('no control: '+l);e.click();await sleep(350)};const open=async t=>{const e=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label').includes(t)&&e.getAttribute('aria-label')!==t)??[...document.querySelectorAll('button,[role=button]')].find(b=>b.textContent.includes(t));if(!e)throw new Error('no chat: '+t);e.click();await sleep(600)};const type=async t=>{const b=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(b,t);b.dispatchEvent(new Event('input',{bubbles:true}));await sleep(200)};`;
const late = setTimeout(() => { console.log('timed out'); chrome.kill(); process.exit(1); }, 55000);
try {
  await Promise.all(jobs.map(async job => {
    const cut = job.indexOf('='); const name = job.slice(0, cut); const [size, mode = 'desktop', ...js] = job.slice(cut + 1).split(':'); const [width, height] = size.split('x').map(Number);
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true }); const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, s); await send('Runtime.enable', {}, s); await send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' }, s);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mode === 'mobile' ? 2 : 1, mobile: mode === 'mobile' }, s); if (mode === 'mobile') await send('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
    if (process.env.SCENE !== 'live') await send('Page.addScriptToEvaluateOnNewDocument', { source: mock }, s);
    await send('Page.navigate', { url }, s); await sleep(1500);
    if (js.length) { const r = await send('Runtime.evaluate', { expression: `(async()=>{${HELPERS}${js.join(':')}})()`, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) problems.push(`${name}: ${r.exceptionDetails.exception?.description?.split('\n')[0]}`); if (r.result?.value) console.log(name, r.result.value); }
    const shot = await send('Page.captureScreenshot', { format: 'png' }, s); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
    const fit = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight?"PAGE OVERFLOWS":"fits"', returnByValue: true }, s); console.log(name, fit.result.value);
  }));
} finally { clearTimeout(late); console.log(problems.length ? problems.join('\n') : 'no page errors'); const gone = new Promise(done => chrome.once('exit', done)); chrome.kill(); await gone; await sleep(500); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); }
process.exit(0);
