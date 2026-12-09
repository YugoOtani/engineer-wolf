// HTTP サーバー。Node.js 標準の http モジュールだけで動く。
// API と frontend/public/ の静的ファイルを配信する。

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { CreateGameRequest, CreateGameResponse, ErrorResponse } from '../../shared/api.ts';
import { createGame } from './game/game.ts';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = '127.0.0.1'; // ローカル専用
const PUBLIC_DIR = fileURLToPath(new URL('../../frontend/public/', import.meta.url));

// ───────────── API ─────────────

async function handleCreateGame(req: IncomingMessage): Promise<CreateGameResponse> {
  const body = (await readJsonBody(req)) as Partial<CreateGameRequest>;
  return createGame(String(body.name ?? ''));
}

// ───────────── 静的ファイル（frontend/public/） ─────────────

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

async function serveStatic(res: ServerResponse, pathname: string): Promise<void> {
  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
  const filePath = resolve(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR.endsWith(sep) ? PUBLIC_DIR : PUBLIC_DIR + sep)) {
    return sendJson<ErrorResponse>(res, 404, { error: 'Not Found' }); // public/ の外は読ませない
  }
  try {
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream' });
    res.end(content);
  } catch {
    sendJson<ErrorResponse>(res, 404, { error: 'Not Found' });
  }
}

// ───────────── リクエストの振り分け ─────────────

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  try {
    if (req.method === 'POST' && url.pathname === '/api/games') {
      return sendJson(res, 200, await handleCreateGame(req));
    }
    if (url.pathname.startsWith('/api/')) {
      return sendJson<ErrorResponse>(res, 404, { error: 'Not Found' });
    }
    return await serveStatic(res, url.pathname);
  } catch (error) {
    console.error(error);
    return sendJson<ErrorResponse>(res, 500, { error: 'サーバーでエラーが起きました' });
  }
});

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw === '' ? {} : JSON.parse(raw);
}

function sendJson<T>(res: ServerResponse, status: number, data: T): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

server.listen(PORT, HOST, () => {
  console.log(`エンジニア人狼: http://localhost:${PORT}`);
});
