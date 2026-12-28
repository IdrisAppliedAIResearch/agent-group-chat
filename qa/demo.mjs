// The app with sample data instead of a bridge: npm run demo. Pick a scene of mock.js with ?scene=files.
import fs from 'node:fs';
import { createServer } from 'vite';

// One of the sample files is a web page. Its closing script tag would end the script tag that this goes into.
const mock = fs.readFileSync(new URL('./mock.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const server = await createServer({
  plugins: [{ name: 'sample-data', transformIndexHtml: () => [{ tag: 'script', injectTo: 'head-prepend', children: `const SCENE = new URLSearchParams(location.search).get('scene') ?? 'busy';\n${mock}` }] }],
});
await server.listen();
server.printUrls();
