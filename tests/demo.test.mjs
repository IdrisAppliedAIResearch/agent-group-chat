// The first thing that the README tells a stranger to do.
import assert from 'node:assert/strict'; import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import test from 'node:test'; import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

test('npm run demo shows the chats', { timeout: 90_000 }, async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'chat-demo-'));
  const demo = spawn(process.execPath, ['qa/demo.mjs'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const url = await new Promise((yes, no) => {
      let said = '';
      demo.stdout.on('data', data => { said += data; const found = /http:\/\/\S+\/group\//.exec(said.replaceAll(/\x1b\[[0-9;]*m/g, '')); if (found) yes(found[0]); });
      demo.once('exit', code => no(new Error(`the demo ended with ${code}`)));
    });
    const { stdout } = spawnSync(process.execPath, ['qa/shots.mjs', out, `demo=393x852:mobile:for (let i = 0; i < 100 && !document.body.innerText.includes("Duplicate finder"); i++) await sleep(200);return document.body.innerText`], { cwd: root, encoding: 'utf8', env: { ...process.env, SCENE: 'live', SHOT_URL: url } });
    assert.match(stdout, /no page errors/);
    assert.match(stdout, /Duplicate finder/);
  } finally {
    demo.kill();
    fs.rmSync(out, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
