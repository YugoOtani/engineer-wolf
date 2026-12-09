// /api/games の下のルート。ハンドラはパスのすぐ後ろに書く（Hono の Best Practices）。
// hc で型を付けるため、ルートはメソッドをつなげて書く（.post(...).post(...)）。
// ハンドラが大きくなったら、games/ フォルダに分けてハンドラを別ファイルに出す。

import { Hono, type Context } from 'hono';
import { validator } from 'hono/validator';

import type { ErrorResponse } from '../../../shared/api.ts';
import type { GameService } from '../service/game-service.ts';
import { errorResponse, PLAYER_ID_HEADER, TOKEN_HEADER, validateAuthHeaders } from './common.ts';

// ゲームを作るとき・参加するときの本文を検証する。value の型がそのまま hc 側のリクエストの型になる
function validateName(value: { name?: unknown }, c: Context) {
  if (typeof value.name !== 'string' || value.name === '') {
    return c.json({ error: '名前を入力してください' } satisfies ErrorResponse, 400);
  }
  return { name: value.name };
}

export function gamesRoutes(service: GameService) {
  return (
    new Hono()
      // ゲームを作る。作った人がホストになる
      .post('/', validator('json', validateName), (c) => {
        const result = service.createGame(c.req.valid('json').name);
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // ゲームに参加する
      .post('/:gameId/players', validator('json', validateName), (c) => {
        const result = service.joinGame(c.req.param('gameId'), c.req.valid('json').name);
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // ゲームを始める（ホストだけ）
      .post('/:gameId/start', validator('header', validateAuthHeaders), (c) => {
        const headers = c.req.valid('header');
        const result = service.startGame(c.req.param('gameId'), headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        // 役職は返さない。本人の役職は段階3の GET /private で取る
        return c.body(null, 204);
      })
  );
}
