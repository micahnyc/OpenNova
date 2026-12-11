// The story editor's HTTP API. It writes files in the repository, so it only answers
// this computer, and only requests another website could not have sent.
//
//   GET    /api/stories             game data and every story
//   PUT    /api/stories/<id>        save a story
//   DELETE /api/stories/<id>        delete a story
//   POST   /api/stories/<id>/play   start a story in the running game

import type { IncomingMessage, ServerResponse } from 'node:http';
import { type GameData, isStoryShape, StoryIdPattern } from '@freestartrader/shared';
import type { StoryStore } from './content.js';

const Prefix = '/api/stories';
const MaxBody = 1024 * 1024;

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export interface EditorApiOptions {
  data: GameData;
  store: StoryStore;
  /** Called after a story changes on disk. */
  onChange(): Promise<void>;
  /** Starts a story in the running game; returns why it couldn't, or null. */
  play(id: string): string | null;
}

/**
 * Refuses other computers and other websites. The Host check stops a site that points
 * its own name at this machine; the JSON content type makes browsers ask permission
 * first for cross-site writes, which this server never gives.
 */
function checkCaller(req: IncomingMessage): void {
  const address = req.socket.remoteAddress ?? '';
  const host = (req.headers.host ?? '').replace(/:\d+$/, '');
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)
    || !['localhost', '127.0.0.1', '[::1]'].includes(host)) {
    throw new HttpError(403, 'The story editor only works on the computer running the game');
  }
  if (req.method !== 'GET' && !req.headers['content-type']?.startsWith('application/json')) {
    throw new HttpError(415, 'Send JSON');
  }
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MaxBody) throw new HttpError(413, 'That story is too large');
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  catch {
    throw new HttpError(400, 'That is not valid JSON');
  }
}

/** Returns a handler that answers editor requests and leaves others alone. */
export function createEditorApi(o: EditorApiOptions) {
  async function respond(req: IncomingMessage, pathname: string): Promise<unknown> {
    checkCaller(req);
    const [id = '', action, ...rest] = pathname.slice(Prefix.length + 1).split('/');
    if (rest.length) throw new HttpError(404, 'Not found');

    if (!id) {
      if (req.method !== 'GET') throw new HttpError(405, 'Not allowed');
      return { data: o.data, ...(await o.store.load()) };
    }
    if (!StoryIdPattern.test(id)) throw new HttpError(400, 'That is not a valid story id');

    if (action === 'play' && req.method === 'POST') {
      const problem = o.play(id);
      if (problem) throw new HttpError(409, problem);
      return { ok: true };
    }
    if (action !== undefined) throw new HttpError(404, 'Not found');
    if (req.method === 'PUT') {
      const story = await readBody(req);
      if (!isStoryShape(story) || story.id !== id) {
        throw new HttpError(400, 'That is not in the story format');
      }
      await o.store.save(story);
      await o.onChange();
      return { ok: true };
    }
    if (req.method === 'DELETE') {
      await o.store.remove(id);
      await o.onChange();
      return { ok: true };
    }
    throw new HttpError(405, 'Not allowed');
  }

  return (req: IncomingMessage, res: ServerResponse): boolean => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (pathname !== Prefix && !pathname.startsWith(`${Prefix}/`)) return false;
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(body));
    };
    respond(req, pathname)
      .then((body) => reply(200, body))
      .catch((e: Error) => reply(e instanceof HttpError ? e.status : 500, { error: e.message }));
    return true;
  };
}
