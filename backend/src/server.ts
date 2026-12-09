// HTTP サーバー。Node.js 標準の http モジュールだけで動く。
//
//   操作（カードの提出など） … REST（POST）。結果やエラーはレスポンスで返す
//   状態の変化の通知         … SSE（Server-Sent Events）。「変わった」とだけ伝える
//   状態の取得               … REST（GET /shared と GET /private）。通知を受けたクライアントが取り直す
//
// 通知に中身を載せず必ず取り直させるのは、公開範囲の判定を view.ts の1か所に集めるため。
// リクエストとレスポンスの型は shared/api.ts を参照。

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  ChangedEvent,
  DevActionRequest,
  ErrorResponse,
  JoinRequest,
  JoinResponse,
  OkResponse,
  PrivateView,
  RulesResponse,
  SharedView,
  StartRequest,
} from '../../shared/api.ts';
import { GameError, type Game } from './game/game.ts';
import { buildPrivateView, buildSharedView } from './game/view.ts';
import { AREAS, AREA_LABELS, CARDS, ROLES, TEAMS } from './game/rules.ts';
import * as store from './store.ts';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = '127.0.0.1'; // ローカル専用。外部からは接続させない
const PUBLIC_DIR = fileURLToPath(new URL('../../frontend/public/', import.meta.url));
const MAX_BODY_BYTES = 10_000;

// ───────────── API ─────────────

interface RouteContext {
  req: IncomingMessage;
  /** パスの (...) で取り出した値。params[0] はゲームID */
  params: string[];
  /** POST の JSON。中身はクライアントが送ったままなので、Game 側で検証する */
  body: Record<string, unknown>;
}

interface Route {
  method: 'GET' | 'POST';
  path: RegExp;
  handle: (ctx: RouteContext) => unknown;
}

const routes: Route[] = [
  {
    // 画面表示に使うラベル類（ルールの定数）
    method: 'GET',
    path: /^\/api\/rules$/,
    handle: (): RulesResponse => ({ areas: AREAS, areaLabels: AREA_LABELS, roles: ROLES, cards: CARDS, teams: TEAMS }),
  },
  {
    // ゲームを作る（作った人がホストとして参加する）
    method: 'POST',
    path: /^\/api\/games$/,
    handle: ({ body }): JoinResponse => store.createGame((body as Partial<JoinRequest>).name),
  },
  {
    // ゲームに参加する
    method: 'POST',
    path: /^\/api\/games\/([\w-]+)\/join$/,
    handle: ({ params, body }): JoinResponse => store.joinGame(params[0], (body as Partial<JoinRequest>).name),
  },
  {
    // ゲームを開始する（ホストだけ）
    method: 'POST',
    path: /^\/api\/games\/([\w-]+)\/start$/,
    handle: ({ params, body, req }): OkResponse => {
      const { game, playerId } = authorize(params[0], req);
      game.start(playerId, { sprintCount: Number((body as Partial<StartRequest>).sprintCount) });
      return { ok: true };
    },
  },
  {
    // 共有データ（参加者全員に同じ内容）
    method: 'GET',
    path: /^\/api\/games\/([\w-]+)\/shared$/,
    handle: ({ params, req }): SharedView => {
      const { game } = authorize(params[0], req); // 参加者であることだけ確かめる
      return buildSharedView(game);
    },
  },
  {
    // 個人データ（本人だけ）
    method: 'GET',
    path: /^\/api\/games\/([\w-]+)\/private$/,
    handle: ({ params, req }): PrivateView => {
      const { game, playerId } = authorize(params[0], req);
      return buildPrivateView(game, playerId);
    },
  },
  {
    // 「準備完了」（PLANNING / RETRO）
    method: 'POST',
    path: /^\/api\/games\/([\w-]+)\/ready$/,
    handle: ({ params, req }): OkResponse => {
      const { game, playerId } = authorize(params[0], req);
      game.markReady(playerId);
      return { ok: true };
    },
  },
  {
    // 開発フェーズの行動を提出する（cardId が null ならパス）
    method: 'POST',
    path: /^\/api\/games\/([\w-]+)\/dev-action$/,
    handle: ({ params, body, req }): OkResponse => {
      const { game, playerId } = authorize(params[0], req);
      game.submitDevAction(playerId, body as Partial<DevActionRequest>);
      return { ok: true };
    },
  },
];

/** Authorization: Bearer <token> を確かめ、ゲームとプレイヤーIDを返す */
function authorize(gameId: string, req: IncomingMessage): { game: Game; playerId: string } {
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '');
  const game = store.getGame(gameId);
  const playerId = store.authenticate(gameId, token);
  return { game, playerId };
}

// ───────────── SSE（状態の変化の通知） ─────────────
// ブラウザの EventSource はヘッダーを付けられないので、トークンはクエリで受け取る。
// GET /api/games/:id/events?token=...

const EVENTS_PATH = /^\/api\/games\/([\w-]+)\/events$/;

function handleEvents(req: IncomingMessage, res: ServerResponse, gameId: string, url: URL): void {
  const game = store.getGame(gameId);
  store.authenticate(gameId, url.searchParams.get('token'));

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  const send = (version: number) => {
    const event: ChangedEvent = { version };
    res.write(`event: changed\ndata: ${JSON.stringify(event)}\n\n`);
  };
  send(game.version); // つないだ直後に一度送り、クライアントに最新状態を取らせる

  const unsubscribe = game.subscribe(send);
  const heartbeat = setInterval(() => res.write(': keep-alive\n\n'), 25_000); // 切断防止
  req.on('close', () => {
    unsubscribe();
    clearInterval(heartbeat);
  });
}

// ───────────── 静的ファイル（frontend/public/） ─────────────

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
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
    const eventsMatch = url.pathname.match(EVENTS_PATH);
    if (req.method === 'GET' && eventsMatch) {
      return handleEvents(req, res, eventsMatch[1], url);
    }

    for (const route of routes) {
      const match = url.pathname.match(route.path);
      if (req.method === route.method && match) {
        const body = req.method === 'POST' ? await readJsonBody(req) : {};
        const result = await route.handle({ req, params: match.slice(1), body });
        return sendJson(res, 200, result);
      }
    }

    if (url.pathname.startsWith('/api/')) {
      return sendJson<ErrorResponse>(res, 404, { error: 'Not Found' });
    }
    return await serveStatic(res, url.pathname);
  } catch (error) {
    if (error instanceof GameError) {
      return sendJson<ErrorResponse>(res, error.status, { error: error.message });
    }
    console.error(error);
    return sendJson<ErrorResponse>(res, 500, { error: 'サーバーでエラーが起きました' });
  }
});

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY_BYTES) throw new GameError(413, 'リクエストが大きすぎます');
  }
  if (raw === '') return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new GameError(400, 'JSON の形式が正しくありません');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new GameError(400, 'JSON はオブジェクトで送ってください');
  }
  return parsed as Record<string, unknown>;
}

function sendJson<T>(res: ServerResponse, status: number, data: T): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

server.listen(PORT, HOST, () => {
  console.log(`エンジニア人狼: http://localhost:${PORT}`);
});
