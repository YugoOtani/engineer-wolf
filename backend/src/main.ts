// サーバ側のエントリーポイント。API（handler.ts）と、Vite でビルドしたフロント（frontend/dist/）を配信する。

import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';

import { GameStore } from './repository/store.ts';
import { createApp } from './handler.ts';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = '127.0.0.1'; // ローカル専用

// serveStatic の root は起動したディレクトリからの相対パスで渡す
const DIST_DIR = relative(process.cwd(), fileURLToPath(new URL('../../frontend/dist/', import.meta.url)));

const app = new Hono();
app.route('/', createApp(new GameStore()));
app.use('/*', serveStatic({ root: DIST_DIR }));

serve({ fetch: app.fetch, port: PORT, hostname: HOST }, () => {
  console.log(`エンジニア人狼: http://localhost:${PORT}`);
});
