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
test('the sample data has scenes', () => assert.ok(scenes.length > 10));
describe('every scene', { concurrency: 4 }, () => {
  for (const scene of [...scenes, 'login', 'down']) {
    const chat = ['first', 'login', 'down'].includes(scene) ? '' : ":document.querySelector('[aria-label*=\"finder\"]')?.click();await sleep(600)";
    test(scene, async () => {
      const { stdout } = await run(process.execPath, ['qa/shots.mjs', out, `${scene}-phone=360x740:mobile${chat}`, `${scene}-desktop=1440x900:desktop${chat}`],
        { cwd: root, env: { ...process.env, SCENE: scene, SHOT_URL: server.resolvedUrls.local[0] } });
      assert.match(stdout, /-phone fits/); assert.match(stdout, /-desktop fits/); assert.match(stdout, /no page errors/);
    });
  }
});
