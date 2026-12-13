// The story editor on the public site. There's no backend there to write story files,
// so its requests are answered here and changes are kept in this browser only.

import { isStoryShape } from '@freestartrader/shared';
import {
  data, type DemoMessage, loadStories, openChannel, setStory, showBanner,
} from './content.js';

const channel = openChannel();

/** Asks a game preview open in another tab to start a story. Returns why it couldn't. */
function play(id: string): Promise<string | null> {
  return new Promise((resolve) => {
    const listener = ({ data: message }: MessageEvent<DemoMessage>) => {
      if (message.type === 'played') done(message.problem);
    };
    const done = (problem: string | null) => {
      clearTimeout(timer);
      channel.removeEventListener('message', listener);
      resolve(problem);
    };
    const timer = setTimeout(() => done('Open the game preview in another tab first'), 1000);
    channel.addEventListener('message', listener);
    channel.postMessage({ type: 'play', id } satisfies DemoMessage);
  });
}

async function answer(method: string, path: string, body: unknown): Promise<[number, unknown]> {
  const [id = '', action] = path.split('/').slice(1);
  if (!id) return [200, { data, stories: loadStories(), unreadable: [] }];
  if (action === 'play') {
    const problem = await play(id);
    return problem ? [409, { error: problem }] : [200, { ok: true }];
  }
  if (method === 'PUT') {
    if (!isStoryShape(body) || body.id !== id) {
      return [400, { error: 'That is not in the story format' }];
    }
    setStory(id, body);
  }
  else if (method === 'DELETE') setStory(id, null);
  channel.postMessage({ type: 'storiesChanged' } satisfies DemoMessage);
  return [200, { ok: true }];
}

const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (!url.startsWith('/api/stories')) return realFetch(input, init);
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) as unknown : undefined;
  const [status, result] = await answer(init?.method ?? 'GET', url.slice('/api/stories'.length), body);
  return new Response(JSON.stringify(result), { status });
};

await import('../editor.js');
showBanner('Online demo: changes are saved in this browser only, not to the game');
