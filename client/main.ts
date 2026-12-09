// 動作確認用の1画面。
//   上: 共有ボード（全員に同じ内容が見える情報）… shared-board.ts
//   下: 個人エリアを人数分（そのプレイヤーにしか見えない情報と操作）… player-screen.ts
// 本番ではプレイヤーごとにスマホで、共有ボードと自分の個人エリアだけを見る想定（RULE.md §1）。
//
// 「新しいゲームを始める」は、本物の API を順に呼んでいるだけ:
//   POST /api/games（プレイヤー1がホストとして作成）
//   → POST /api/games/:id/join（プレイヤー2〜N）
//   → POST /api/games/:id/start（ホストのトークンで開始）

import type { JoinResponse, OkResponse, RulesResponse, SharedView, StartRequest } from '../src/shared/api.ts';
import { ApiError, callApi } from './api.ts';
import { PlayerScreen } from './player-screen.ts';
import { SharedBoard } from './shared-board.ts';

const form = document.querySelector<HTMLFormElement>('#new-game')!;
const message = document.querySelector<HTMLElement>('#message')!;
const grid = document.querySelector<HTMLElement>('#screens')!;

const rules = await callApi<RulesResponse>('GET', '/api/rules');
const board = new SharedBoard({ root: document.querySelector<HTMLElement>('#shared')!, rules });
let screens: PlayerScreen[] = [];
let events: EventSource | null = null;
let sharedVersion = 0;

async function startNewGame(playerCount: number, sprintCount: number): Promise<void> {
  // 前のゲームの表示と接続を片付ける
  events?.close();
  screens.forEach((screen) => screen.destroy());
  screens = [];
  board.clear();
  sharedVersion = 0;

  const host = await callApi<JoinResponse>('POST', '/api/games', undefined, { name: 'プレイヤー1' });
  const players: JoinResponse[] = [host];
  for (let i = 2; i <= playerCount; i++) {
    players.push(await callApi<JoinResponse>('POST', `/api/games/${host.gameId}/join`, undefined, { name: `プレイヤー${i}` }));
  }

  for (const player of players) {
    const root = document.createElement('article');
    grid.append(root);
    screens.push(new PlayerScreen({ ...player, rules, root }));
  }
  // 開始前に SSE につないでおく（開始の通知を受け取るため）
  events = connectEvents(host.gameId, host.token);

  const start: StartRequest = { sprintCount };
  await callApi<OkResponse>('POST', `/api/games/${host.gameId}/start`, host.token, start);
  message.textContent = `ゲームID: ${host.gameId}`;
}

/**
 * SSE につなぎ、通知が来たら共有データを取り直して、共有ボードと全員の個人エリアを更新する。
 *
 * 本番ではスマホごとに自分のトークンで1本ずつつなぐ。
 * この画面でパネルごとにつなぐと、ブラウザの同時接続数の上限（同じサーバーへ6本まで）を
 * SSE だけで使い切り、データの取得が順番待ちのまま止まってしまう。そのため1本を共有している。
 * 通知の中身は「変わった」ことだけで、共有データも全員同じ内容なので、ホストのトークンで取っても情報は漏れない。
 */
function connectEvents(gameId: string, token: string): EventSource {
  const source = new EventSource(`/api/games/${gameId}/events?token=${encodeURIComponent(token)}`);
  source.addEventListener('changed', () => {
    void run(async () => {
      const shared = await callApi<SharedView>('GET', `/api/games/${gameId}/shared`, token);
      if (shared.version < sharedVersion) return; // 後から届いた古いレスポンスは捨てる
      sharedVersion = shared.version;

      board.render(shared);
      await Promise.all(screens.map((screen) => screen.refresh(shared)));
    });
  });
  return source;
}

// ───────────── 画面上部のボタン ─────────────

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  void run(() => startNewGame(Number(data.get('playerCount')), Number(data.get('sprintCount'))));
});

document.querySelector('#all-ready')!.addEventListener('click', () => {
  void run(async () => {
    for (const screen of screens) {
      if (screen.phase === 'PLANNING' || screen.phase === 'RETRO') await screen.markReady();
    }
  });
});

document.querySelector('#auto-submit')!.addEventListener('click', () => {
  void run(async () => {
    for (const screen of screens) await screen.autoSubmit();
  });
});

/** 処理中のエラーを画面上部に出す */
async function run(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    message.textContent = error instanceof ApiError ? `エラー: ${error.message}` : String(error);
  }
}
