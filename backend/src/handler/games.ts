// /api/games の下のルート。ハンドラはパスのすぐ後ろに書く（Hono の Best Practices）。
// hc で型を付けるため、ルートはメソッドをつなげて書く（.post(...).get(...)）。
// レスポンスに出すゲームの状態は service が game/view.ts を通して作る。ここで加工しないこと。
// ハンドラでは、ルートに結びついた値（c.req.param と c.req.valid）を最初に変数に取り出し、そのあとは値だけを渡す。
// こうしておくと、残りの処理は型を気にせず関数に切り出せる（例: sse.ts の streamChanges）。
// ハンドラが大きくなったら、games/ フォルダに分けてハンドラを別ファイルに出す。

import { Hono, type Context } from 'hono';
import { validator } from 'hono/validator';

import type { ErrorResponse } from '../../../shared/api.ts';
import type { GameService } from '../service/game-service.ts';
import { errorResponse, PLAYER_ID_HEADER, TOKEN_HEADER, validateAuthHeaders } from './common.ts';
import { streamChanges } from './sse.ts';
import { validateAction, validateCommand, validateSettings } from './game-input.ts';

// ゲームを作るとき・参加するときの本文を検証する。value の型がそのまま hc 側のリクエストの型になる
function validateName(value: { name?: unknown } | null, c: Context) {
  if (typeof value?.name !== 'string' || value.name === '') {
    return c.json({ error: '名前を入力してください' } satisfies ErrorResponse, 400);
  }
  return { name: value.name };
}

function validateSharedQuery(value: { poll?: string }): { poll?: '1' } {
  return value.poll === '1' ? { poll: '1' } : {};
}

export function gamesRoutes(service: GameService) {
  return (
    new Hono()
      // ゲームを作る。作った人がホストになる
      .post('/', validator('json', validateName), (c) => {
        const { name } = c.req.valid('json');
        const result = service.createGame(name);
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // ゲームに参加する
      .post('/:gameId/players', validator('json', validateName), (c) => {
        const gameId = c.req.param('gameId');
        const { name } = c.req.valid('json');
        const result = service.joinGame(gameId, name);
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // ゲームから抜ける（開始前だけ）
      .delete('/:gameId/players/me', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const result = service.leaveGame(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      // スプリント数・必要工数・役職の人数を決める（開始前、ホストだけ）
      .put('/:gameId/settings', validator('header', validateAuthHeaders), validator('json', validateSettings), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const settings = c.req.valid('json');
        const result = service.configureGame(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER], settings);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      // ゲームを始める（ホストだけ）
      .post('/:gameId/start', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const result = service.startGame(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        // 役職は返さない。本人の役職は GET /private で取る
        return c.body(null, 204);
      })
      // 手札からカードを1枚出し、作業対象を決める（開発フェーズ）。何を出したかは返さない
      .post('/:gameId/actions', validator('header', validateAuthHeaders), validator('json', validateAction), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const { turn, ...action } = c.req.valid('json');
        const result = service.submitAction(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER], action, turn);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      .post('/:gameId/commands', validator('header', validateAuthHeaders), validator('json', validateCommand), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const { turn, command } = c.req.valid('json');
        const result = service.command(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER], command, turn);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      // 振り返りを終えて、次に進む準備ができたことにする（レトロスペクティブ）
      .post('/:gameId/ready', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const result = service.markReady(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      // 準備完了を取り消す（レトロスペクティブ）
      .delete('/:gameId/ready', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const result = service.cancelReady(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        return c.body(null, 204);
      })
      // 全員に同じ内容の状態（参加者だけが見られる）
      .get('/:gameId/shared', validator('header', validateAuthHeaders), validator('query', validateSharedQuery), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const { poll } = c.req.valid('query');
        const result = service.getShared(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER], poll === '1');
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // 本人だけに見せる状態
      .get('/:gameId/private', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        const result = service.getPrivate(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER]);
        if (!result.ok) return errorResponse(c, result.error);
        return c.json(result.value, 200);
      })
      // 状態が変わったことを SSE で知らせる（参加者だけ）。中身は載せない
      .get('/:gameId/events', validator('header', validateAuthHeaders), (c) => {
        const gameId = c.req.param('gameId');
        const headers = c.req.valid('header');
        return streamChanges(c, (onChange) =>
          service.subscribe(gameId, headers[PLAYER_ID_HEADER], headers[TOKEN_HEADER], onChange),
        );
      })
  );
}
