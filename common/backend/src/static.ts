// Static file serving with the same endpoint model as OpenSpace's stock backend:
// `--directories` is a list of [endpoint, directory] pairs, served at /<endpoint>/.

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';

const MimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary',
};

export interface Endpoint {
  name: string;
  dir: string;
}

export function parseDirectories(list: string[]): Endpoint[] {
  const endpoints: Endpoint[] = [];
  for (let i = 0; i + 1 < list.length; i += 2) {
    endpoints.push({ name: list[i]!.replace(/^\/+|\/+$/g, ''), dir: path.resolve(list[i + 1]!) });
  }
  // Longest endpoint first, so "showcomposer/hub" wins over "showcomposer".
  return endpoints.sort((a, b) => b.name.length - a.name.length);
}

export function createStaticHandler(endpoints: Endpoint[], redirect: string) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname).replace(/^\/+/, '');

    if (pathname === '') {
      res.writeHead(302, { Location: `/${redirect}/` }).end();
      return;
    }

    const endpoint = endpoints.find(
      (e) => pathname === e.name || pathname.startsWith(`${e.name}/`),
    );
    if (!endpoint) {
      res.writeHead(404).end('Not found');
      return;
    }
    if (pathname === endpoint.name) {
      res.writeHead(302, { Location: `/${endpoint.name}/` }).end();
      return;
    }

    const relative = pathname.slice(endpoint.name.length + 1);
    const file = path.resolve(endpoint.dir, relative);
    if (file !== endpoint.dir && !file.startsWith(endpoint.dir + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    await serveFile(file, res);
  };
}

/** Sends a file, or a directory's index.html, or 404 if there is neither. */
export async function serveFile(
  file: string, res: ServerResponse, cacheControl = 'no-cache',
): Promise<void> {
  try {
    let info = await stat(file);
    if (info.isDirectory()) {
      file = path.join(file, 'index.html');
      info = await stat(file);
    }
    res.writeHead(200, {
      'Content-Type': MimeTypes[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': cacheControl,
    });
    createReadStream(file).pipe(res);
  }
  catch {
    res.writeHead(404).end('Not found');
  }
}
