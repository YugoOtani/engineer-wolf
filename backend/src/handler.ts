// API のルート定義。実行環境（Node.js、Bun、Workers など）に依存するものは置かないこと
// 起動と静的ファイルの配信は main.ts で行う。
// フロントは AppType から型付きのクライアント（hc）を作るので、リクエストとレスポンスの型はここから決まる。

import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { validator } from 'hono/validator';

import type { ErrorResponse } from '../../shared/api.ts';
import type { GameStore } from './repository/store.ts';

// POST /games の本文を検証する。value の型がそのまま hc 側のリクエストの型になる
function validateCreateGame(value: { name?: unknown }, c: Context) {
  if (typeof value.name !== 'string' || value.name === '') {
    return c.json({ error: '名前を入力してください' } satisfies ErrorResponse, 400);
  }
  return { name: value.name };
}

/** API の app を作る。store は外から渡す（テストでは ID を固定した store を渡す） */
export function createApp(store: GameStore) {
  const app = new Hono()
    .basePath('/api')
    .post('/games', validator('json', validateCreateGame), (c) => {
      const result = store.createGame(c.req.valid('json').name);
      if (!result.ok) return c.json({ error: result.error } satisfies ErrorResponse, 500);
      return c.json(result.value, 200);
    });

  // /api/ の下で、どのルートにも当たらなかったもの。
  // notFound() は、この app を main.ts で別の app に組み込むと使われないので、全部を受けるルートで返す
  app.all('*', (c) => c.json({ error: 'Not Found' } satisfies ErrorResponse, 404));

  app.onError((error, c) => {
    if (error instanceof HTTPException) {
      // JSON が壊れているときなど、Hono が投げる 4xx
      return c.json({ error: error.message } satisfies ErrorResponse, error.status);
    }
    console.error(error);
    return c.json({ error: 'サーバーでエラーが起きました' } satisfies ErrorResponse, 500);
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
