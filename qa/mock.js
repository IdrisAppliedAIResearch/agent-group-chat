// Sample bridge data for screenshots. Injected before the app loads; shots.mjs defines SCENE.
const ago = seconds => new Date(Date.now() - seconds * 1000).toISOString();
let sequence = 0;
const message = (id, sender, to, text, age, extra = {}) => ({ id, sequence: ++sequence, kind: 'text', sender, created_at: ago(age), status: 'received', text, heard: extra.heard ?? null, mime: null, media_url: null, metadata: { audience: to, channel: sender === 'human' ? 'human' : 'peer', ...extra.metadata }, files: extra.files ?? [], attachments: (extra.attachments ?? []).map(([name, size, type, url, width, height, opens], index) => ({ name, size, type, width, height, opens, url: url === undefined ? `/api/files/${id}/${index}` : url })), choices: extra.choices ?? [], conversation_id: 'c1', deliver_to: to === 'both' ? ['desktop', 'laptop'] : [to] });
const turn = (message_id, device, state, extra = {}) => ({ message_id, device, origin: 'human', state, detail: '', retried: false, queued_at: ago(400), started_at: ago(380), finished_at: ['queued', 'delivered', 'preparing', 'working'].includes(state) ? null : ago(60), progress: null, ...extra });
const chat = (id, title, last_message, age, working = [], needs_you = false) => ({ id, title, last_message, last_sender: 'desktop', created_at: ago(age + 900), updated_at: ago(age), requires_laptop: 1, status: 'active', working, needs_you });
const ready = { state: 'ready', model: 'muse-glimmer' };
const online = (working = false) => ({ state: 'online', since: ago(900), model: { state: 'ready', model: 'muse-glimmer-1.5-30b-iq3-xxs' }, working });
const chats = [chat('c1', 'Duplicate finder tool', 'All 12 tests pass on both machines.', 5, ['laptop']), chat('c2', 'Laptop fans are loud', 'Chrome was using 40% CPU in the background.', 3600, ['desktop'], true), chat('c3', 'Backup comparison', 'My pick is restic.', 90000), chat('c4', 'A much longer chat title that has to be cut off somewhere sensible', 'Reads: 268 tok/s', 200000)];
const report = 'Tested on Python 3.13. **2 bugs found.**\n\n1. A file that is locked by another program stops the scan.\n2. `--min-size 0` hides empty files.\n\n| Case | Result |\n|---|---|\n| Same size, different content | ok |\n| Hard links | ok |\n| Locked file | **fails** |\n\n```powershell\npython dupes.py C:\\Test --json\n```';
const talk = [
  message('m1', 'human', 'desktop', 'Build a small tool that finds duplicate files, and have the laptop test it.', 900),
  message('m2', 'desktop', 'laptop', 'Test this tool on your machine with tricky cases. Report bugs, do not fix them.', 700, { files: ['dupes/dupes.py', 'dupes/README.md', 'dupes/tests/test_dupes.py', 'dupes/tests/data.bin'] }),
  message('m3', 'laptop', 'human', 'Halfway through. **9 of 14** cases checked.', 500),
  message('m4', 'laptop', 'both', report, 300, { metadata: { channel: 'settlement', reply_to: 'm2' } }),
  message('m5', 'desktop', 'both', 'Both fixed. I am sending it back for a second round.', 200, { metadata: { channel: 'settlement', reply_to: 'm1' } }),
  message('m6', 'human', 'laptop', 'check very long file names too', 60),
];
const answer = (id, sender, reply_to, text, age, extra = {}) => message(id, sender, 'both', text, age, { ...extra, metadata: { channel: 'settlement', reply_to } });
const done = [turn('m1', 'desktop', 'completed'), turn('m2', 'laptop', 'completed', { origin: 'desktop' })];
// a picture and two seconds of sound, made here so the scenes need no files
const picture = (w, h) => 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#5b7f95"/><circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 3}" fill="#d9e4ea"/></svg>`);
// a bar chart and something that looks like a QR code
const chart = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" font-family="Arial" font-size="34" text-anchor="middle"><rect width="100%" height="100%" fill="#fff"/><text x="600" y="80" font-size="46">Cups of tea last week</text>${[2, 3, 1, 4, 5, 2, 0].map((cups, i) => `<rect x="${130 + i * 145}" y="${680 - cups * 105}" width="95" height="${cups * 105}" fill="#3b82c4"/><text x="${177 + i * 145}" y="735">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</text><text x="${177 + i * 145}" y="${665 - cups * 105}">${cups}</text>`).join('')}<path d="M95 680h1030" stroke="#333" stroke-width="3"/></svg>`);
const code = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="165" height="165" viewBox="-4 -4 33 33" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h33v33h-33z"/><path d="${Array.from({ length: 625 }, (_, i) => [i % 25, Math.floor(i / 25)]).filter(([x, y]) => { const [a, b] = [Math.min(x, 24 - x), Math.min(y, 24 - y)], corner = a < 8 && b < 8 && !(x > 16 && y > 16), ring = Math.max(Math.abs(a - 3), Math.abs(b - 3)); return corner ? ring === 3 || ring < 2 : (x * 7 + y * 13 + x * y * 5) % 11 < 5; }).map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')}"/></svg>`);
const sound = () => { const n = 16000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer); [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']].forEach(([at, text]) => [...text].forEach((c, i) => { b[at + i] = c.charCodeAt(0); })); v.setUint32(4, 36 + n, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); v.setUint32(40, n, true); return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b)); };
const media = (id, sender, to, kind, media_url, text, age, extra = {}) => ({ ...message(id, sender, to, text, age, extra), kind, media_url, mime: kind === 'image' ? 'image/svg+xml' : 'audio/wav' });
// a one-page PDF, and what is inside the text files of the scenes, by name; every other file has one line
const paper = 'data:application/pdf;base64,' + btoa('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 420 595]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj 4 0 obj<</Length 48>>stream\nBT /F1 28 Tf 60 500 Td (Two bugs found) Tj ET\nendstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>');
const INSIDE = {
  'dupes.py': '"""Find files with the same content."""\nimport hashlib\nimport sys\nfrom collections import defaultdict\nfrom pathlib import Path\n\n\ndef digest(path: Path, block: int = 1 << 20) -> str:\n    """Hash a file in blocks, so that large ones fit in memory."""\n    total = hashlib.sha256()\n    with path.open("rb") as file:\n        while chunk := file.read(block):\n            total.update(chunk)\n    return total.hexdigest()\n\n\ndef find(root: Path, minimum: int = 1) -> list[list[Path]]:\n    sizes = defaultdict(list)\n    for path in root.rglob("*"):\n        if path.is_file() and path.stat().st_size >= minimum:\n            sizes[path.stat().st_size].append(path)\n    groups = defaultdict(list)\n    for size, paths in sizes.items():\n        if len(paths) > 1:  # only files of the same size can be the same, so all the others never have to be read at all\n            for path in paths:\n                groups[size, digest(path)].append(path)\n    return [paths for paths in groups.values() if len(paths) > 1]\n\n\nif __name__ == "__main__":\n    for group in find(Path(sys.argv[1])):\n        print(*group, sep="\\n", end="\\n\\n")\n',
  'README.md': '# Duplicate finder\n\nFinds files with the **same content**, whatever they are called.\n\n![A screenshot](docs/shot.png)\n\n## Use\n\n```powershell\npython dupes.py C:\\Pictures --json\n```\n\n| Option | Meaning |\n|---|---|\n| `--min-size` | Skip smaller files |\n| `--json` | For other programs |\n\n### Limits\n\n1. Locked files are skipped.\n2. See [the tests](tests/test_dupes.py) and [Python](https://www.python.org).\n\n<script>document.title = "it ran"</script>\n\n- [x] Hard links\n- [ ] Network drives\n',
  'page.html': '<!doctype html>\n<h1>Report</h1>\n<script>document.title = "it ran"</script>\n<img src="x" onerror="document.title = \'it ran\'">\n',
  'empty.txt': '',
  'dentist.ics': 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nSUMMARY:Dentist\r\nDTSTART:20270105T093000\r\nDTEND:20270105T100000\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n',
};
// 43 invented project names
const names = Array.from({ length: 43 }, (_, i) => ['garden', 'weather', 'recipe', 'photo', 'music', 'travel', 'chess'][i % 7] + '-' + ['planner', 'station', 'notes', 'archive-with-a-longer-name', 'tools', 'website', 'backup'][Math.floor(i / 7)]);
const comparison = `Read-only check, nothing was changed.\n\n### 1) Project folder\n\n| Name | Type | Last change | Number of files |\n|---|---|---|--:|\n${names.slice(0, 9).map((name, i) => `| ${name} | Folder | 2026-0${i + 1}-12 | ${(i + 3) * 37} |`).join('\n')}\n\n**9 entries**, none of them hidden.\n\n### 2) Names\n\n| Name | Exists |\n|---|---|\n${names.map((name, i) => `| ${name} | ${i < 9 ? '**True**' : 'False'} |`).join('\n')}\n\n### 3) Summary\n\n**9 of ${names.length} exist.**`;
const lengthy = [
  message('m1', 'human', 'desktop', `Compare the project folders of both machines.\n\n${'Look at every folder on its own, and tell me which copy is newer and why you think so. '.repeat(34)}`, 900),
  message('m2', 'desktop', 'laptop', `READ-ONLY task. Do **not** create, edit, move or delete anything.\n\n1) List the project folder with hidden entries: name, type, last change.\n\n2) For each name below, report True if it exists and False if not:\n${names.join(', ')}\n\n3) Say how many of the ${names.length} exist. ${'Do not open any folder, and do not guess. '.repeat(16)}`, 700, { attachments: [['names.txt', 912, 'text']] }),
  answer('m3', 'laptop', 'm2', comparison, 500),
  answer('m3b', 'laptop', 's.followup.2', `The search through the older backups has ended as well. ${'None of the names appears in them, and nothing was changed. '.repeat(6)}`, 400),
  message('m4', 'desktop', 'both', `This is the script.\n\n\`\`\`python\n${INSIDE['dupes.py'].repeat(2)}\`\`\``, 300),
  message('m5', 'desktop', 'human', `Three folders differ. ${'The copy on the laptop is newer, but it lacks two files that were added here last week. '.repeat(26)}\n\nWhat should I do with them?`, 60, { choices: ['Merge both', 'Keep the newer ones'], attachments: [['differences.md', 2100, 'markdown']] }),
];
const word = 'C:/Users/me/Projects/' + 'averyveryveryverylongfoldername'.repeat(4) + '/file.py';
// the chat with Claude alone: what Claude wrote has been read, what the person wrote is `read` as soon as Claude has seen it
const alone = (state, working, last, needs_you = false) => ({ presence: { desktop: { model: ready, working: true }, laptop: online(), claude: { state, working } }, turns: [], conversations: [{ ...chat('c1', 'Claude', last, 5, working ? ['claude'] : [], needs_you), with: 'claude', last_sender: 'claude' }, ...chats.slice(1)] });
const seen = item => ({ ...item, status: 'read' });
const evening = [
  seen(message('m1', 'human', 'claude', 'Upgrade the laptop to the new model, please.\nTell me when it runs', 3000)),
  message('m2', 'claude', 'human', 'On it. The download is **18.4 GB**, about 25 minutes. Until then the old model stays loaded.', 2900),
  message('m3', 'claude', 'human', 'Loaded, and it answers. Both compared:\n\n| | Old | New |\n|---|--:|--:|\n| Reads | 268 tok/s | 341 tok/s |\n| Writes | 21 tok/s | 27 tok/s |\n\n```powershell\ncurl http://127.0.0.1:8080/health\n```\nThe numbers are in the file.', 1200, { attachments: [['speed.png', 41230, 'image', chart, 1200, 800], ['numbers.csv', 812, 'text']] }),
  seen(media('m4', 'human', 'claude', 'audio', sound(), '', 900, { heard: 'Good. Keep the old one for a week, and then delete it.' })),
  message('m5', 'claude', 'human', 'Noted. I will ask you before it goes.', 880),
  seen(media('m6', 'human', 'claude', 'image', picture(1200, 800), 'What does this warning on the laptop mean?', 300)),
];
const SCENES = {
  // both agents at work
  busy: { messages: talk, presence: { desktop: { model: ready, working: true }, laptop: online(true) }, turns: [...done, turn('m6', 'laptop', 'working', { started_at: ago(75), progress: { steps: 4, tool: 'pwsh', last_activity_at: ago(2) } }), turn('m1', 'desktop', 'working', { started_at: ago(20), progress: { steps: 2, tool: null, last_activity_at: ago(1) } })] },
  // everything finished and ready
  idle: { messages: talk.slice(0, 5), presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: done },
  // the desktop agent is stopped until the person answers
  permission: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: true }, laptop: online() }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'pwsh', last_activity_at: ago(3) } })], approvals: [{ id: 'a1', tool: 'pwsh', reason: 'This command removes one target.', command: "Remove-Item -LiteralPath 'C:\\Users\\me\\Projects\\old-backups\\2026-10-03-full.zip' -Force" }] },
  // the desktop works on something typed in its own app, so there is no turn for it
  own: { messages: talk.slice(1, 3), presence: { desktop: { model: ready, working: true }, laptop: online(true) }, turns: [turn('m2', 'laptop', 'working', { started_at: ago(75), progress: { steps: 4, tool: 'pwsh', last_activity_at: ago(2) } })], conversations: [chat('c1', 'Duplicate finder tool', 'Halfway through.', 5, ['desktop', 'laptop']), ...chats.slice(1)] },
  // the same as permission, with a long script, a long reason and a second request behind it
  script: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: true }, laptop: online() }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'pwsh', last_activity_at: ago(3) } })], approvals: [{ id: 'a1', tool: 'pwsh', reason: 'This command writes outside the project folder, and it starts a program that was not used in this chat before. Check both paths.', command: Array.from({ length: 30 }, (_, i) => `Copy-Item 'C:\\Users\\me\\Projects\\dupes\\part-${i}.py' 'D:\\backup\\'`).join('\n') }, { id: 'a2', tool: 'pwsh', reason: '', command: 'dir' }] },
  // a request far longer than any screen, such as a deletion of many files
  endless: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: true }, laptop: online() }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'pwsh', last_activity_at: ago(3) } })], approvals: [{ id: 'a1', tool: 'pwsh', reason: 'This command writes outside the project folder.', command: Array.from({ length: 160 }, (_, i) => `Copy-Item 'C:\\Users\\me\\Projects\\dupes\\part-${i}.py' 'D:\\backup\\'`).join('\n') }] },
  // the laptop asks for permission, and is gone when the person answers
  laptop: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: false }, laptop: online(true) }, turns: [turn('m2', 'laptop', 'working', { origin: 'desktop', started_at: ago(75), progress: { steps: 4, tool: 'pwsh', last_activity_at: ago(2) } })], approvals: [{ id: 'a3', device: 'laptop', asked_at: ago(20), tool: 'pwsh', reason: 'This command removes a folder.', command: "Remove-Item -LiteralPath 'C:\\Users\\me\\Projects\\dupes\\old' -Recurse" }] },
  // both ask at once, the laptop first, and the desktop has a second one
  both: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: true }, laptop: online(true) }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'pwsh', last_activity_at: ago(3) } }), turn('m2', 'laptop', 'working', { origin: 'desktop', started_at: ago(75), progress: { steps: 4, tool: 'pwsh', last_activity_at: ago(2) } })], approvals: [{ id: 'a1', device: 'desktop', asked_at: ago(9), tool: 'pwsh', reason: 'This command removes one target.', command: "Remove-Item -LiteralPath 'C:\\Users\\me\\Projects\\old-backups\\2026-10-03-full.zip' -Force" }, { id: 'a2', device: 'desktop', asked_at: ago(8), tool: 'pwsh', reason: '', command: 'dir' }, { id: 'a3', device: 'laptop', asked_at: ago(20), tool: 'pwsh', reason: 'This command removes a folder.', command: "Remove-Item -LiteralPath 'C:\\Users\\me\\Projects\\dupes\\old' -Recurse" }] },
  // the desktop agent asked something and waits; the laptop goes on
  question: { messages: [...talk.slice(0, 3), message('m7', 'desktop', 'human', 'Two copies of **invoice.pdf** differ in one byte. Which one should I keep?', 40, { choices: ['The newer one', 'The older one', 'Both, and rename the second one so that neither is lost'] })], presence: { desktop: { model: ready, working: true }, laptop: online(true) }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'ask_user_question', last_activity_at: ago(40) } }), turn('m2', 'laptop', 'working', { started_at: ago(75), progress: { steps: 4, tool: 'pwsh', last_activity_at: ago(2) } })], conversations: [chat('c1', 'Duplicate finder tool', 'Which one should I keep?', 5, ['desktop', 'laptop'], true), ...chats.slice(1)] },
  // laptop off, one message waiting, one that failed, one stopped
  trouble: { messages: talk, presence: { desktop: { model: { state: 'none' }, working: false }, laptop: { state: 'offline', since: ago(600), detail: 'The laptop is off, asleep, or away from the network.', model: { state: 'none' }, working: false } }, turns: [turn('m1', 'desktop', 'cancelled'), turn('m2', 'laptop', 'failed', { detail: 'The model could not start: VRAM not freed (used 8000 MiB).' }), turn('m6', 'laptop', 'queued', { started_at: null })], notice: 'Paused: the desktop agent gave the laptop 40 tasks without hearing from you. Send a message to continue.' },
  // laptop starting up, model loading
  waking: { messages: talk.slice(0, 2), presence: { desktop: { model: { state: 'loading', model: 'muse-glimmer' }, working: true }, laptop: { state: 'starting', since: ago(8), detail: 'Starting the laptop agent.', model: { state: 'none' }, working: false } }, turns: [turn('m1', 'desktop', 'preparing', { detail: 'Getting the model ready.' }), turn('m2', 'laptop', 'queued', { started_at: null })] },
  // silent for too long
  stuck: { messages: talk, presence: { desktop: { model: ready, working: false }, laptop: online(true) }, turns: [turn('m6', 'laptop', 'working', { progress: { steps: 4, tool: null, last_activity_at: ago(200) } })] },
  // pictures and sound, both ways; sending never finishes
  media: { messages: [message('m1', 'human', 'both', 'What is on this screen?', 700), media('m2', 'human', 'desktop', 'image', picture(1200, 800), 'The fan curve, from the laptop.', 600), media('m3', 'human', 'both', 'image', picture(400, 1600), '', 500), media('m4', 'human', 'laptop', 'audio', sound(), 'note.wav', 400), media('m5', 'laptop', 'human', 'image', picture(300, 200), 'A small one.', 300), media('m6', 'desktop', 'both', 'audio', sound(), '', 200), media('m7', 'desktop', 'both', 'image', null, 'gone.png', 100)], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // recordings and what they say: not written down, two minutes long, with a caption, short
  voice: { messages: [media('m1', 'human', 'desktop', 'audio', sound(), '', 900), media('m2', 'human', 'both', 'audio', sound(), '', 700, { heard: `I want to sort the pictures of the garden. ${'Put the ones with flowers in one folder and the ones with trees in another, and keep the dates in the names. '.repeat(16)}That is all.` }), message('m3', 'desktop', 'both', 'Sorted. 212 pictures show flowers, 87 show trees, and 9 show both.', 500, { metadata: { channel: 'settlement', reply_to: 'm2' } }), media('m4', 'human', 'desktop', 'audio', sound(), 'The noise I meant', 300, { heard: 'Listen. There. It starts right after the click.' }), media('m5', 'human', 'laptop', 'audio', sound(), '', 60, { heard: 'Put the nine that show both in the folder with the flowers, please. And tell me when the backup is through.' })], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // the laptop checks what the desktop answers: a 👍 on the answer, also a short one, the other way round, and without an answer; at the end it waits
  check: { messages: [message('m1', 'human', 'both', 'Which photo folders can go?', 900), answer('m2', 'desktop', 'm1', 'Two are copies: **garden-old** and **garden (2)**. Every picture in them is in *garden* too.', 840), answer('m3', 'laptop', 'm1', '👍', 790), message('m4', 'human', 'both', 'Is the backup through?', 700), answer('m5', 'desktop', 'm4', 'Yes.', 680), answer('m6', 'laptop', 'm4', ' 👍🏽 ', 660), message('m7', 'human', 'both', 'And yours, laptop?', 600), answer('m8', 'desktop', 'm7', '👍', 580), answer('m9', 'laptop', 'm7', 'Also through, since 9 o’clock. 212 pictures were new.', 540), message('m10', 'human', 'laptop', 'Stay on until I am back, please', 400), answer('m11', 'laptop', 'm10', '👍', 380), message('m12', 'human', 'both', 'Then delete the two copies, but keep the dates', 60)], presence: { desktop: { model: ready, working: true }, laptop: online() }, turns: [turn('m12', 'desktop', 'working', { started_at: ago(55), progress: { steps: 3, tool: 'pwsh', last_activity_at: ago(2) } }), turn('m12', 'laptop', 'queued', { detail: 'After the desktop, to check and complete its answer.', started_at: null })] },
  // pictures the agents made: named in the text, a small one, two without a word, an album, one that was not sent
  pictures: { messages: [message('m1', 'human', 'desktop', 'draw me a chart of my tea last week', 900), answer('m2', 'desktop', 'm1', 'Here is your chart, 17 cups in total, most of them on Friday:\n\n![Cups of tea last week](<C:\\Users\\me\\chat-files\\1\\tea-last-week.png>)\n\nSaved as [tea-last-week.png](<C:\\Users\\me\\chat-files\\1\\tea-last-week.png>).', 860, { attachments: [['tea-last-week.png', 41230, 'image', chart, 1200, 800]] }), message('m3', 'human', 'laptop', 'and a qr code for https://example.com/menu', 700), answer('m4', 'laptop', 'm3', 'QR code for https://example.com/menu:\n\n![QR code for the menu](<C:\\Users\\me\\chat-files\\1\\menu-qr.png>)\n\nFile: menu-qr.png', 650, { attachments: [['menu-qr.png', 912, 'image', code, 165, 165]] }), message('m5', 'human', 'desktop', 'show me the two garden pictures', 500), answer('m6', 'desktop', 'm5', 'Here they are. The old one, ![before the summer](<C:\\Users\\me\\garden\\old.png>), is no longer there.', 460, { attachments: [['garden/spring.jpg', 412000, 'image', picture(1600, 1067), 1600, 1067], ['garden/tree.jpg', 388000, 'image', picture(800, 1200), 800, 1200]] }), answer('m7', 'laptop', 'm5', 'And six more from here:', 300, { attachments: [...Array.from({ length: 6 }, (_, i) => [`garden/bed-${i + 1}.jpg`, 300000, 'image', picture(900 + 100 * i, 1200 - 80 * i), 900 + 100 * i, 1200 - 80 * i]), ['garden/list.txt', 640, 'text']] })], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // formulas on a line of their own and in a line, a wide one, one that is none, prices, and dollar signs in code
  formulas: { messages: [message('m1', 'human', 'desktop', 'explain the quadratic formula and compound interest', 900), answer('m2', 'desktop', 'm1', String.raw`## The quadratic formula

An equation $ax^2 + bx + c = 0$ with $a \ne 0$ has the solutions

$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$

The term $b^2 - 4ac$ is called the **discriminant**. For $x^2 - 5x + 6 = 0$:

- $x = \dfrac{5 + 1}{2} = 3$
- $x = \dfrac{5 - 1}{2} = 2$

Check: $2^2 - 5(2) + 6 = 4 - 10 + 6 = 0$ ✓`, 860), answer('m3', 'laptop', 'm1', String.raw`## Compound interest

$$A = P\left(1 + \frac{r}{n}\right)^{nt}$$

- $P$ = principal (starting amount)
- \(r\) = yearly rate as a decimal

Invest **\$1,000** at **5% per year** for **3 years**.
\[
A = 1000(1.05)^3 = 1000 \times 1.157625 = \$1,157.63
\]
**Interest earned: \$157.63**

Simple interest would give only \$150 ($1000 \times 0.05 \times 3$). A coffee costs $5 and a cake $7, so that is $20/month or less.`, 700), answer('m4', 'desktop', 'm1', String.raw`A wide one:

$$\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2} \approx 0.8862, \quad \sum_{i=1}^{n} i = \frac{n(n+1)}{2}, \quad \begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad-bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$$

In a line: $a_1 + a_2 + a_3 + a_4 + a_5 + a_6 + a_7 + a_8 + a_9 + a_{10} + a_{11} + a_{12}$ and on.

Not a formula: $$\frac{1}{$$ and $\href{https://example.org}{x}$. In code: ${'`'}$x$${'`'}

${'```'}sh
echo $HOME and $$ stay
${'```'}`, 500)], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // long words and names, every way a message can go wrong; sending fails
  edge: { messages: [message('m1', 'human', 'both', `Look at ${word} please`, 900, { files: [word, 'b.txt'] }), message('m2', 'desktop', 'laptop', `# Plan\n\nCheck \`${word}\`.\n\n- [x] one\n- [ ] two\n  - nested\n\n> A quote.\n\n### Then\n\n| Path | Size |\n|---|---|\n| ${word.slice(0, 60)} | 12 |`, 700), message('m3', 'human', 'laptop', 'And this one?', 60)], presence: { desktop: { model: ready, working: true }, laptop: { state: 'incompatible', since: ago(60), detail: 'The laptop bridge speaks protocol 3, not 4. Redeploy it.', model: { state: 'none' }, working: false } }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 128, tool: 'mcp__very_long_server_name__do_something', last_activity_at: ago(2) }, started_at: ago(7300) }), turn('m1', 'laptop', 'interrupted', { detail: 'The laptop has no record of this task.' }), turn('m2', 'laptop', 'expired', { detail: 'Not delivered: the laptop was unavailable for too long. Nothing was run.' }), turn('m3', 'laptop', 'queued', { started_at: null })], conversations: [chat('c1', 'Duplicate finder tool with a title that is far too long for one line of any phone', '@laptop **Look** at `this`', 5, ['desktop', 'laptop']), ...chats.slice(1)] },
  // files of every kind, from everyone; one is gone, one cannot be read, one is empty, one is too large to show
  files: { messages: [message('m1', 'human', 'desktop', 'Have the laptop test the tool. My notes are in the file.', 900, { attachments: [['notes.txt', 812, 'text']] }), message('m2', 'desktop', 'laptop', 'Test this tool with tricky cases.', 700, { attachments: [['dupes.py', 4213, 'text']] }), message('m3', 'laptop', 'human', 'Done. **2 bugs found.**', 500, { attachments: [['README.md', 1874, 'markdown'], ['result.png', 88064, 'image', picture(1200, 800)], ['report.pdf', 48300, 'pdf', paper]] }), message('m4', 'desktop', 'laptop', '', 400, { attachments: [['data.bin', 1258291, 'other'], ['old-notes.txt', 300, 'text', null]] }), message('m5', 'laptop', 'both', 'The whole folder, with the fix.', 200, { attachments: [['dupes/dupes.py', 4400, 'text'], ['dupes/README.md', 1874, 'markdown'], ['dupes/docs/a-very-long-name-for-a-picture-of-the-result-on-the-laptop.png', 91200, 'image', picture(400, 1600)], ['dupes/docs/page.html', 180, 'text'], ['dupes/docs/broken.csv', 512, 'text'], ['dupes/docs/empty.txt', 0, 'text'], ['dupes/logs/full.log', 3565158, 'text'], ['dupes/data.bin', 524288, 'other'], ...Array.from({ length: 24 }, (_, i) => [`dupes/tests/test_case_${i + 1}.py`, 900 + 37 * i, 'text'])] })], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // documents from the person: with a caption, without a word, a picture sent as a document; and a link of the person
  documents: { messages: [message('m1', 'human', 'desktop', 'Does anything in this plan overlap?', 900, { attachments: [['Garden plan for next year.pdf', 184320, 'pdf', paper]] }), answer('m2', 'desktop', 'm1', 'Two beds overlap on page 1. The rest fits.', 860), message('m3', 'human', 'both', '', 700, { attachments: [['seeds-and-prices.csv', 2140, 'text']] }), message('m4', 'human', 'laptop', '', 690, { attachments: [['bed.png', 96000, 'image', picture(900, 600), 900, 600]] }), answer('m5', 'laptop', 'm3', 'The tomatoes are the most expensive, $4.20 a bag.', 640), message('m6', 'human', 'desktop', 'use the sizes from https://example.org/beds and **not** the old ones', 60)], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // an event for the calendar and a contact
  entries: { messages: [message('m1', 'human', 'desktop', 'Put the dentist in my calendar, and send me her number', 900), answer('m2', 'desktop', 'm1', 'Tuesday, January 5, 9:30 to 10:00, with a reminder the evening before.', 860, { attachments: [['dentist.ics', 412, 'text', undefined, undefined, undefined, 'calendar'], ['Dr. Example.vcf', 180, 'text', undefined, undefined, undefined, 'contact']] })], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // both have what they run on restarted: during the call, and long after the last sign of life
  restarting: { messages: talk, presence: { desktop: { model: ready, working: true }, laptop: online(true) }, turns: [turn('m1', 'desktop', 'working', { started_at: ago(320), progress: { steps: 2, tool: 'restart_service', last_activity_at: ago(300) } }), turn('m6', 'laptop', 'preparing', { started_at: ago(75), progress: { steps: 4, tool: 'restart_service', last_activity_at: ago(20) } })] },
  // long messages: from the person, a task and two reports between the agents, code and running text for the person; files and choices stay in view
  long: { messages: lengthy, presence: { desktop: { model: ready, working: true }, laptop: online() }, turns: [turn('m1', 'desktop', 'working', { progress: { steps: 6, tool: 'ask_user_question', last_activity_at: ago(40) } }), turn('s.followup.2', 'laptop', 'completed', { origin: 'desktop' })] },
  // a report with a wide table and one of 43 rows, and the same for the person
  table: { messages: [...lengthy.slice(0, 3), answer('m6', 'desktop', 'm1', comparison, 100)], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // single line breaks, next to lists, a table and code, which already have their own
  breaks: { messages: [message('m1', 'human', 'desktop', 'Milk\nBread\nTwo lemons\n\nand play a round with the laptop', 900), message('m2', 'desktop', 'laptop', 'We are playing tic-tac-toe. You are O, I am X. The fields are numbered:\n\n1 | 2 | 3\n4 | 5 | 6\n7 | 8 | 9\n\nThe board after my first move:\n. | . | .\n. | X | .\n. | . | .\n\nIt is **your** turn. Reply with\nONE number only.', 700), message('m3', 'laptop', 'desktop', '1', 600), message('m4', 'desktop', 'both', '**My move: 3**\n\n```\nO | . | X\n--+---+--\n. | X | .\n--+---+--\n. | . | .\n```\nRules we agreed on:\n- one move at a time\n- corners first,\n  then the edges\n\n1. X begins\n2. O follows\n\n| Field | Mark |\n|---|---|\n| 1 | O |\n| 5 | X |\n\n> A quote\n> on two lines\n\nHard break here:  \nand a normal one\nafter it.', 300)], presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [] },
  // ten chats about different things
  list: { messages: talk.slice(0, 3), presence: { desktop: { model: ready, working: false }, laptop: online() }, turns: [], conversations: [['c1', 'Duplicate finder tool', 'All 12 tests pass.', 5], ['c2', 'Laptop fans are loud', 'Chrome was using 40% CPU.', 900, ['desktop'], true], ['c3', 'Rename photos the way I like', '214 photos renamed.', 4000, ['laptop']], ['c4', 'Why does the wifi drop at night?', 'The router restarts at 3.', 9000], ['c5', 'Battery life test', '7 h 40 min.', 90000], ['c6', 'Write a letter to the landlord', 'Here is a friendlier version.', 100000], ['c7', 'New headphones to buy', 'These three are worth it.', 190000], ['c8', 'Hello there', 'Hi!', 280000], ['c9', 'Compare note apps', 'My pick is the second.', 370000], ['c10', 'Sunday', 'Done.', 460000]].map(item => chat(...item)) },
  // Claude alone with the person: writing, with a question, away
  claude: { messages: [...evening, seen(message('m7', 'human', 'claude', 'and is it safe to ignore', 200))], ...alone('online', true, 'and is it safe to ignore') },
  claudeAsks: { messages: [...evening, message('m7', 'claude', 'human', 'The fan was blocked for a moment. The old model takes 18.4 GB and the disk is nearly full. What should I do?', 60, { choices: ['Delete the old model', 'Move it to the desktop', 'Leave everything as it is'] })], ...alone('online', false, 'What should I do?', true) },
  claudeAway: { messages: [...evening, message('m7', 'human', 'claude', '@laptop was silent for ten minutes. Look into it when you are back', 200)], ...alone('away', false, '@laptop was silent for ten minutes.') },
  claudeNew: { messages: [], ...alone('online', false, '') },
  // someone the app does not know, and Claude in a chat of the devices
  stranger: { messages: [...talk.slice(0, 2), message('m3', 'claude', 'human', 'I had a look: the locked file is the log of the scan itself.', 500, { choices: ['Skip it'] }), message('m4', 'tablet', 'human', 'Hello from a new device.', 400)], presence: { desktop: { model: ready, working: false }, laptop: online(), tablet: { state: 'online' } }, turns: [{ ...turn('m1', 'tablet', 'working') }], conversations: [chat('c1', 'Duplicate finder tool', 'Hello from a new device.', 5, ['claude', 'tablet']), ...chats.slice(1)] },
  // a new chat, and an app with no chats at all
  empty: { messages: [], presence: { desktop: { model: ready, working: false }, laptop: { state: 'stopped', since: ago(60), model: { state: 'none' }, working: false } }, turns: [] },
  first: { conversations: [], presence: { desktop: { model: ready, working: false }, laptop: online() } },
};
const scene = SCENES[SCENE] ?? SCENES.busy;
// what the bridge says about this chat in the list follows from its turns and requests
const open = (scene.turns ?? []).filter(t => ['queued', 'delivered', 'preparing', 'working'].includes(t.state)).map(t => t.device);
const listed = [{ ...chats[0], working: [...new Set(open)], needs_you: Boolean(scene.approvals) }, ...chats.slice(1)];
const state = { ok: true, version: 1, notice: null, approvals: [], conversations: listed, conversation_id: 'c1', messages: [], turns: [], ...scene };
const realFetch = window.fetch;
window.fetch = async (input, options) => {
  const path = String(input?.url ?? input);
  if (!path.includes('/api/')) return realFetch(input, options);
  if (options?.method && options.method !== 'GET') (window.calls ??= []).push(`${options.method} ${path} ${options.body ?? ''}`.slice(0, 200));
  const reply = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
  if (SCENE === 'login') return reply({ ok: false, error: 'authentication required' }, 401);
  if (SCENE === 'down') throw new TypeError('Failed to fetch');
  if (path.includes('/api/files/')) {
    const [id, index] = path.split('/').slice(-2), file = state.messages.find(item => item.id === id).attachments[parseInt(index)].name.split('/').at(-1);
    await new Promise(done => setTimeout(done, 150));
    if (file === 'broken.csv') return reply({ ok: false, error: 'The disk did not answer.' }, 500);
    return new Response(INSIDE[file] ?? `This is ${file}.\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (path.endsWith('/messages') && SCENE === 'media') return new Promise(() => {});
  if (path.endsWith('/messages') && SCENE === 'edge') return reply({ error: 'The desktop is out of disk space.' }, 507);
  if (path.endsWith('/messages') && options?.method === 'POST') {
    // What was sent stands in the chat from now on, as the bridge would show it.
    const { id, kind, text, name, mime, data_base64 } = JSON.parse(options.body), to = /^@(desktop|laptop) ?/.exec(text), url = `data:${mime};base64,${data_base64}`;
    const type = /\.pdf$/i.test(name) ? 'pdf' : /\.(png|jpe?g|webp|gif)$/i.test(name) ? 'image' : /\.(bin|zip|docx|xlsx|mp4|heic)$/i.test(name) ? 'other' : 'text';
    const withClaude = state.conversations.some(item => item.id === 'c1' && item.with === 'claude'), sent = message(id, 'human', withClaude ? 'claude' : to?.[1] ?? 'both', withClaude ? text : text.replace(/^@(desktop|laptop) ?/, ''), 0, { attachments: name ? [[name, Math.floor(data_base64.length * 0.75), type, type === 'image' ? url : undefined]] : [] });
    state.messages = [...state.messages, kind === 'image' || kind === 'audio' ? { ...sent, kind, mime, media_url: url } : sent];
  }
  if (path.includes('/approvals/')) {
    if (SCENE === 'laptop') return reply({ ok: false, error: 'The laptop did not answer. It may be off or asleep.' }, 502);
    state.approvals = state.approvals.filter(({ id }) => !path.endsWith(`/${id}`));
  }
  if (!path.includes('/api/state')) return reply({ ok: true, authenticated: true });
  // Later requests are held open, like the real bridge does while nothing changes.
  if (path.includes('wait=20')) return new Promise(() => {});
  const asked = /conversation=([^&]+)/.exec(path)?.[1];
  return reply(state.conversations.some(({ id }) => id === asked) ? state : { ok: true, version: 1, presence: state.presence, conversations: state.conversations });
};
