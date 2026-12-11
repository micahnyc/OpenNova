import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { playable, StoryStore } from '../src/content.ts';
import { createEditorApi } from '../src/editorApi.ts';
import { data, stories } from './data.ts';

let dir: string;
let store: StoryStore;
let changes = 0;
let port: number;
const server = createServer((req, res) => {
  if (!api(req, res)) res.writeHead(404).end('static');
});
let api: ReturnType<typeof createEditorApi>;

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'stories-'));
  store = new StoryStore(dir);
  api = createEditorApi({
    data,
    store,
    onChange: async () => { changes++; },
    play: (id) => (id === 'missing' ? 'No such story' : null),
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  port = (server.address() as AddressInfo).port;
});
after(async () => {
  server.close();
  await rm(dir, { recursive: true, force: true });
});

function call(
  method: string, url: string, body?: unknown, headers: Record<string, string> = {},
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1', port, method, path: url,
      headers: { 'Content-Type': 'application/json', Host: `localhost:${port}`, ...headers },
    }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => {
        let parsed: unknown = text;
        try { parsed = JSON.parse(text); }
        catch { /* not JSON */ }
        resolve({ status: res.statusCode!, body: parsed });
      });
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
}

test('stories are saved, listed, played and deleted', async () => {
  const story = stories[0]!;
  assert.equal((await call('PUT', `/api/stories/${story.id}`, story)).status, 200);
  assert.equal(changes, 1);
  assert.deepEqual(await readdir(dir), [`${story.id}.json`]);
  const list = await call('GET', '/api/stories');
  assert.deepEqual(list.body.stories, [story]);
  assert.equal(list.body.data.races.length, data.races.length);
  assert.equal((await call('POST', `/api/stories/${story.id}/play`)).status, 200);
  assert.equal((await call('POST', '/api/stories/missing/play')).status, 409);
  assert.equal((await call('DELETE', `/api/stories/${story.id}`)).status, 200);
  assert.deepEqual(await readdir(dir), []);
});

test('bad ids, mismatched ids and malformed stories are refused', async () => {
  const story = stories[0]!;
  for (const id of ['..%2f..%2fevil', 'UPPER', '%2e%2e']) {
    assert.ok((await call('PUT', `/api/stories/${id}`, { ...story, id })).status >= 400, id);
  }
  assert.equal((await call('PUT', '/api/stories/other', story)).status, 400);
  assert.equal((await call('PUT', '/api/stories/x', { id: 'x' })).status, 400);
  assert.deepEqual(await readdir(dir), []);
  await assert.rejects(store.remove('../game'));
});

test('other websites cannot use the editor', async () => {
  const story = stories[0]!;
  const url = `/api/stories/${story.id}`;
  assert.equal((await call('GET', '/api/stories', undefined, { Host: 'evil.example' })).status, 403);
  assert.equal((await call('PUT', url, story, { 'Content-Type': 'text/plain' })).status, 415);
  assert.deepEqual(await readdir(dir), []);
});

test('requests that are not for the editor are left to the file server', async () => {
  assert.equal((await call('GET', '/freestartrader/')).body, 'static');
  assert.equal((await call('GET', '/api/storiesque')).body, 'static');
});

test('unreadable files are reported, and stories with problems stay out of the game', async () => {
  await writeFile(path.join(dir, 'broken.json'), '{ nope');
  await store.save({ ...stories[0]!, title: '' });
  await store.save(stories[1]!);
  const { stories: loaded, unreadable } = await store.load();
  assert.equal(loaded.length, 2);
  assert.match(unreadable[0]!, /^broken\.json/);
  assert.deepEqual(playable(loaded, data).map((s) => s.id), [stories[1]!.id]);
});
