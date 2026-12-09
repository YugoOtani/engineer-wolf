// API の入口。リソースごとのルート（games.ts など）を app.route() でつなぐ。
// 実行環境（Node.js、Bun、Workers など）に依存するものは置かないこと。起動と静的ファイルの配信は src/main.ts で行う。
// フロントは AppType から型付きのクライアント（hc）を作るので、リクエストとレスポンスの型はここから決まる。

import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

import type { ErrorResponse } from '../../../shared/api.ts';
import type { GameService } from '../service/game-service.ts';
import { noStore } from './common.ts';
import { gamesRoutes } from './games.ts';

/** API の app を作る。service は外から渡す（テストでは ID と乱数を固定した service を渡す） */
export function createApp(service: GameService) {
  const app = new Hono()
    .basePath('/api')
    .use(noStore)
    .route('/games', gamesRoutes(service));

  // /api/ の下で、どのルートにも当たらなかったもの。
  // notFound() は、この app を src/main.ts で別の app に組み込むと使われないので、全部を受けるルートで返す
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
