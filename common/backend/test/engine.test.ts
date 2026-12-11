import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { WebSocketServer } from 'ws';
import { EngineConnection, firstReturn } from '../src/index.ts';

/**
 * A stand-in for OpenSpace with its rule for topics: one that returns a value stays open
 * until its id is used again, and new ones are refused past a limit.
 */
async function fakeOpenSpace(limit: number) {
  const open = new Set<number>();
  let refused = 0;
  const server = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  server.on('connection', (socket) => socket.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.type === 'apiHandshake') return;
    if (!open.has(m.topic) && open.size >= limit) {
      refused++;
      return;
    }
    if (!m.payload.return) {
      open.delete(m.topic);
      return;
    }
    open.add(m.topic);
    socket.send(JSON.stringify({ topic: m.topic, payload: { 1: m.payload.arguments?.[0] ?? m.payload.script } }));
  }));
  await once(server, 'listening');
  const engine = new EngineConnection(`ws://127.0.0.1:${(server.address() as AddressInfo).port}`);
  engine.start();
  await once(engine, 'connected');
  return { engine, open, refused: () => refused, close: () => { engine.stop(); server.close(); } };
}

test('asking many questions never runs out of topics', async () => {
  const os = await fakeOpenSpace(10);
  for (let i = 0; i < 200; i++) {
    assert.equal(firstReturn(await os.engine.call('f', [i], { returnValue: true })), i);
  }
  assert.equal(firstReturn(await os.engine.evaluate('return 1')), 'return 1');
  assert.equal(os.refused(), 0);
  assert.equal(os.open.size, 1);
  os.close();
});

test('questions asked together each get their own answer', async () => {
  const os = await fakeOpenSpace(10);
  for (let round = 0; round < 20; round++) {
    const answers = await Promise.all([0, 1, 2, 3, 4].map((i) =>
      os.engine.call('f', [round * 10 + i], { returnValue: true })));
    assert.deepEqual(answers.map(firstReturn), [0, 1, 2, 3, 4].map((i) => round * 10 + i));
  }
  assert.equal(os.refused(), 0);
  os.close();
});
