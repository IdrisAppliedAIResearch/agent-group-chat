// Builds the app and takes the pictures in docs/images again, with sample data only: npm run pictures
import { execFile, execSync } from 'node:child_process';
import { promisify } from 'node:util';
import { preview } from 'vite';

execSync('npm run build', { stdio: 'inherit' });
const server = await preview({ preview: { port: 4191, host: '127.0.0.1' } });
const SHOT_URL = server.resolvedUrls.local[0];
const shoot = async (SCENE, ...jobs) => console.log((await promisify(execFile)(process.execPath, ['qa/shots.mjs', 'docs/images', ...jobs], { env: { ...process.env, SCENE, SHOT_URL } })).stdout);
try {
  await shoot('list', 'chats=390x844:mobile');
  await shoot('busy', "working=390x844:mobile:await open('Duplicate finder')", "desktop=1280x800:desktop:await open('Duplicate finder')");
  await shoot('permission', "permission=390x844:mobile:await open('Duplicate finder')");
} finally { await server.close(); }
