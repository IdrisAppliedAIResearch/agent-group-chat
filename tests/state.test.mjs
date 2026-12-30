// How the bridge's data becomes what the app shows.
import assert from 'node:assert/strict';
import path from 'node:path';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ root: path.resolve(import.meta.dirname, '..'), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = name => vite.ssrLoadModule(`/src/lib/${name}.ts`);
const [{ normalizeApproval, normalizeMessage, normalizePresence, normalizeTurn, sortMessages }, { deviceStatus, messageStatus, openQuestion }, format, { withColors, pictureOf, COLORS }] = await Promise.all(['normalize', 'devices', 'format', 'pictures'].map(load));

const presence = (laptop = 'online', model = 'ready') => normalizePresence({ desktop: { model: { state: 'ready' }, working: false }, laptop: { state: laptop, model: { state: model }, working: false } });
const turn = (device, state, extra = {}) => normalizeTurn({ message_id: 'm1', device, state, ...extra })[0];
const at = (presence, turns = [], extra = {}) => ({ presence, turns, asking: [], busyIn: {}, working: [], ...extra });

test('a tag at the start of a message is its address, not its text', () => {
  assert.equal(format.taggedDevice('@Laptop: run it'), 'laptop'); assert.equal(format.withoutTag('@laptop, run it'), 'run it');
  assert.equal(format.taggedDevice('ask @laptop'), undefined); assert.equal(format.withoutTag('ask @laptop'), 'ask @laptop');
});

test('the device that is furthest behind decides the ticks', () => {
  const message = normalizeMessage({ id: 'm1', sender: 'human', status: 'received', text: 'hi', deliver_to: ['desktop', 'laptop'] }, 0);
  assert.equal(message.outgoing, true); assert.equal(messageStatus(message, []), 'delivered');
  assert.equal(messageStatus(message, [turn('desktop', 'completed'), turn('laptop', 'queued')]), 'sending');
  assert.equal(messageStatus(message, [turn('desktop', 'working'), turn('laptop', 'completed')]), 'read');
  assert.equal(messageStatus(message, [turn('desktop', 'completed'), turn('laptop', 'failed')]), 'failed');
  assert.equal(messageStatus(message, [turn('desktop', 'completed'), turn('laptop', 'failed', { retried: true })]), 'read');
});

test('each state of a device has its own mark', () => {
  const mark = (device, situation) => deviceStatus(device, situation).mark;
  assert.equal(mark('laptop', at(presence())), 'ready'); assert.equal(mark('laptop', at(presence('offline'))), 'off');
  assert.equal(mark('laptop', at(presence('starting'))), 'soon'); assert.equal(mark('laptop', at(presence('incompatible'))), 'problem');
  assert.equal(mark('laptop', at(presence(), [turn('laptop', 'working')])), 'working');
  for (const [device, other] of [['desktop', 'laptop'], ['laptop', 'desktop']]) { const asks = at(presence(), [], { asking: [device] }); assert.equal(mark(device, asks), 'permission'); assert.equal(mark(other, asks), 'ready'); }
  assert.equal(mark('desktop', at(presence(), [turn('desktop', 'working', { progress: { tool: 'ask_user_question' } })])), 'question');
  const silent = new Date(Date.now() - 200_000).toISOString();
  assert.equal(deviceStatus('laptop', at(presence(), [turn('laptop', 'working', { progress: { last_activity_at: silent } })])).word, 'silent');
  assert.equal(mark('laptop', at(null)), 'off');
});

test('a question stays open until the person answers whoever asked', () => {
  for (const asker of ['desktop', 'claude']) {
    const messages = [{ id: 'q', sender: asker, text: 'Which?', choices: ['A', 'B'], deliver_to: ['human'] }].map(normalizeMessage);
    assert.equal(openQuestion(messages, [], asker)?.id, 'q');
    assert.equal(openQuestion([...messages, normalizeMessage({ id: 'a', sender: 'human', text: 'A', deliver_to: [asker] }, 1)], [], asker), undefined);
  }
});

test('messages keep the order of the bridge, whatever their clocks say', () => {
  const [first, second] = [{ id: 'b', sequence: 1, created_at: '2030-01-02T00:00:00Z' }, { id: 'a', sequence: 2, created_at: '2030-01-01T00:00:00Z' }].map(normalizeMessage);
  assert.deepEqual(sortMessages([second, first]).map(({ id }) => id), ['b', 'a']);
});

test('a formula is a formula, a price stays a price, and code stays code', async () => {
  const { takeFormulas, withSources } = await load('formulas'), found = text => takeFormulas(text).formulas.map(({ tex, display }) => [tex, display]);
  assert.deepEqual(found('With $a^2$ and \\(b\\).'), [['a^2', false], ['b', false]]);
  assert.deepEqual(found('So:\n\n$$\nx = 1\n$$\n'), [['x = 1', true]]);
  for (const text of ['A coffee costs $5 and a cake $7.', 'It is $20/month or US$ 5.', 'In code: `$x$`', '```sh\necho $HOME and $$ stay\n```', 'A mark: \\[INFO\\]']) assert.deepEqual(found(text), [], text);
  const { text, formulas } = takeFormulas('so $x$ it is'); assert.equal(withSources(text, formulas), 'so $x$ it is');
});

test('a permission request belongs to the desktop, unless it says otherwise', () => {
  assert.deepEqual(['laptop', 'desktop', 'toaster', undefined].map(device => normalizeApproval({ id: 'a', device }).device), ['laptop', 'desktop', 'desktop', 'desktop']);
});

test('an Allow takes the owner\'s proof along, if the question asks for one and a lock is there to give it', async () => {
  const { proofFor } = await load('ownerLock'), asked = [], owner = { request: 'r1', text: 'del a.txt' }, base = { id: 'a', device: 'laptop', reason: 'Old file.', command: 'del a.txt' };
  assert.equal(normalizeApproval(base).owner, undefined); assert.deepEqual(normalizeApproval({ ...base, owner }).owner, owner); assert.deepEqual(normalizeApproval({ ...base, owner: {} }).owner, { request: '', text: '' });
  globalThis.window = {}; assert.deepEqual(await proofFor(normalizeApproval({ ...base, owner }), true), {}, 'no lock');
  globalThis.window = { ownerLock: { approve: async question => { asked.push(question); return 'signed'; } } };
  try {
    assert.deepEqual(await proofFor(normalizeApproval(base), true), {}); assert.deepEqual(await proofFor(normalizeApproval({ ...base, owner }), false), {}); assert.equal(asked.length, 0, 'an ordinary question and a Deny ask nobody');
    assert.deepEqual(await proofFor(normalizeApproval({ ...base, owner }), true), { proof: 'signed' }); assert.deepEqual(asked, [{ ...owner, device: 'laptop', shown: 'del a.txt' }], 'whose question it is, and what stands in the bubble');
  } finally { delete globalThis.window; }
});

test('a permission request shows what somebody could hide in it, and leaves the rest alone', async () => {
  const { partsOf, visible } = await load('visible');
  assert.equal(visible("Remove-Item 'C:\\Work\\a\u202etxt.b'"), "Remove-Item 'C:\\Work\\a⟨U+202E⟩txt.b'"); assert.equal(visible('no\u200btes\u00a0a'), 'no⟨U+200B⟩tes⟨U+00A0⟩a');
  for (const text of ['Größe 日本 שלום.txt', '✅ done ⚠️ 👨‍👩‍👧 1️⃣', 'a\n\n\tb']) assert.equal(visible(text), text);
  assert.deepEqual(partsOf('C:\\⟨U+202E⟩a\\שלום'), [{ text: 'C:\\', kind: 'plain' }, { text: '⟨U+202E⟩', kind: 'hidden' }, { text: 'a\\', kind: 'plain' }, { text: 'שלום', kind: 'backwards' }]);
});

test('unknown data does no harm', () => {
  assert.deepEqual(normalizeTurn({ device: 'toaster', state: 'working' }), []); assert.equal(normalizePresence('nonsense'), null);
  assert.equal(normalizeMessage({}, 3).id, 'message-3');
});

test('ten chats get ten colors, and a title decides the picture', () => {
  const chats = Array.from({ length: 10 }, (_, i) => ({ id: `chat-${i}`, title: 'x', createdAt: `2030-01-0${i}` }));
  assert.equal(new Set(withColors(chats).map(({ color }) => color)).size, COLORS.length);
  assert.notDeepEqual(pictureOf({ id: '1', title: 'Fix the printer' }), pictureOf({ id: '1', title: 'Dinner recipe' }));
});
