// サーバーの API を呼ぶためのクライアント側クラス。型は backend/src/handler.ts の AppType から決まる。
// 例: await api.games.$post({ json: { name } })

import { hc } from 'hono/client';

import type { AppType } from '../../backend/src/handler.ts';

export const api = hc<AppType>('/').api;
