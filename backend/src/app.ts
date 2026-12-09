// API のルート定義。実行環境（Node.js、Bun、Workers など）に依存するものは置かないこと
// 起動と静的ファイルの配信は server.ts で行う。

import { Hono } from 'hono';

import type { CreateGameRequest, CreateGameResponse, ErrorResponse } from '../../shared/api.ts';
import { createGame } from './game/game.ts';

export const app = new Hono()
  .basePath('/api')
  .post('/games', async (c) => {
    const body = await c.req.json<Partial<CreateGameRequest>>();
    return c.json<CreateGameResponse>(createGame(String(body.name ?? '')));
  });

// /api/ の下で、どのルートにも当たらなかったもの。
// notFound() は、この app を server.ts で別の app に組み込むと使われないので、全部を受けるルートで返す
app.all('*', (c) => c.json<ErrorResponse>({ error: 'Not Found' }, 404));

app.onError((error, c) => {
  console.error(error);
  return c.json<ErrorResponse>({ error: 'サーバーでエラーが起きました' }, 500);
});

export type AppType = typeof app;
