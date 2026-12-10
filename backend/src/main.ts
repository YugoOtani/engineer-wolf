// サーバ側のエントリーポイント。API（handler/main.ts）と、Vite でビルドしたフロント（frontend/dist/）を配信する。

import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';

import { GameStore } from './repository/store.ts';
import { FileGameStore } from './repository/file-store.ts';
import { GameService } from './service/game-service.ts';
import { createApp } from './handler/main.ts';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '127.0.0.1';

// serveStatic の root は起動したディレクトリからの相対パスで渡す
const DIST_DIR = relative(process.cwd(), fileURLToPath(new URL('../../frontend/dist/', import.meta.url)));

const app = new Hono();
const dataDir = process.env.ENGINEER_WOLF_DATA_DIR;
const service = new GameService(dataDir ? new FileGameStore(dataDir) : new GameStore());
app.route('/', createApp(service));
app.use('/*', serveStatic({ root: DIST_DIR }));

setInterval(() => service.expirePresence(), 1_000).unref();

serve({ fetch: app.fetch, port: PORT, hostname: HOST }, () => {
  console.log(`エンジニア人狼: http://localhost:${PORT}`);
});
