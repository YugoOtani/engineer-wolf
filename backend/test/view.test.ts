// 情報の公開範囲（src/game/view.ts）のテスト。RULE.md §10 の表に対応する。
// ここが壊れると、他人の役職や残存バグ数がクライアントに漏れる。

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildPrivateView, buildSharedView } from '../src/game/view.ts';
import { ALWAYS_BUG, SIX_ROLES, allReady, playDevelopment, setHand, startGame } from './helpers.ts';

describe('§10 共有データ（ゲーム中）', () => {
  it('役職は誰のものも入らない', () => {
    const game = startGame({ roles: SIX_ROLES });
    for (const player of buildSharedView(game).players) {
      assert.equal(player.role, null);
    }
  });

  it('手札は誰のものも入らない', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p2', ['AI_IMPL', 'TEST', 'BUG_FIX']);

    assert.ok(!JSON.stringify(buildSharedView(game)).includes('p2-0'), 'p2 のカードIDが含まれている');
  });

  it('提出したかどうかは入るが、中身は入らない', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p2', ['AI_IMPL']);
    allReady(game);
    game.submitDevAction('p2', { cardId: 'p2-0', area: 'infra' });

    const shared = buildSharedView(game);
    assert.equal(shared.players.find((p) => p.id === 'p2')!.submitted, true);
    assert.ok(!JSON.stringify(shared).includes('p2-0'));
  });

  it('残存バグ数とコミットの非公開情報は入らない（テスト結果だけが入る）', () => {
    const game = startGame({ roles: SIX_ROLES, rng: ALWAYS_BUG });
    setHand(game, 'p1', ['NORMAL_IMPL']);
    playDevelopment(game, { p1: { cardId: 'p1-0', area: 'frontend' } });

    const shared = buildSharedView(game);
    assert.equal(game.areas.frontend.bugs, 1); // 実際にはバグがある
    assert.equal(shared.areas.find((a) => a.key === 'frontend')!.bugs, null);
    assert.equal(shared.commits.find((c) => c.playerId === 'p1')!.secret, undefined);
  });
});

describe('§10 個人データ', () => {
  it('自分の役職・手札・提出内容が入る', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p2', ['AI_IMPL']);
    allReady(game);
    game.submitDevAction('p2', { cardId: 'p2-0', area: 'infra' });

    const mine = buildPrivateView(game, 'p2');
    assert.equal(mine.role, 'BACKEND_ENGINEER');
    assert.deepEqual(mine.hand, [{ id: 'p2-0', type: 'AI_IMPL' }]);
    assert.equal(mine.submission?.cardId, 'p2-0');
  });

  it('他人の個人データは入らない', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p2', ['AI_IMPL']);
    allReady(game);
    game.submitDevAction('p2', { cardId: 'p2-0', area: 'infra' });

    const json = JSON.stringify(buildPrivateView(game, 'p1'));
    assert.ok(!json.includes('p2-0'));
    assert.ok(!json.includes('BACKEND_ENGINEER'));
  });

  it('意図的なバグ混入は本人の個人データにだけ入る', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p5', ['NORMAL_IMPL']);
    playDevelopment(game, { p5: { cardId: 'p5-0', area: 'frontend', sabotage: true } });
    const commitId = game.commits.find((c) => c.playerId === 'p5')!.id;

    assert.deepEqual(buildPrivateView(game, 'p5').sabotagedCommitIds, [commitId]);
    assert.deepEqual(buildPrivateView(game, 'p1').sabotagedCommitIds, []);
    assert.equal(buildSharedView(game).commits.find((c) => c.id === commitId)!.secret, undefined);
  });

  it('偶然のバグは実装した本人にも知らされない', () => {
    const game = startGame({ roles: SIX_ROLES, rng: ALWAYS_BUG });
    setHand(game, 'p1', ['NORMAL_IMPL']);
    playDevelopment(game, { p1: { cardId: 'p1-0', area: 'frontend' } });

    assert.deepEqual(buildPrivateView(game, 'p1').sabotagedCommitIds, []);
  });
});

describe('§12 ゲーム終了後は共有データですべて公開', () => {
  it('全員の役職・残存バグ数・コミットの非公開情報が入る', () => {
    const game = startGame({ roles: SIX_ROLES, sprintCount: 1 });
    setHand(game, 'p5', ['NORMAL_IMPL']);
    playDevelopment(game, { p5: { cardId: 'p5-0', area: 'frontend', sabotage: true } });
    allReady(game);

    const shared = buildSharedView(game);
    assert.equal(shared.phase, 'FINISHED');
    assert.deepEqual(
      shared.players.map((p) => p.role),
      SIX_ROLES,
    );
    assert.equal(shared.areas.find((a) => a.key === 'frontend')!.bugs, 1);
    assert.deepEqual(shared.commits.find((c) => c.playerId === 'p5')!.secret, { causedBug: true, intentional: true });
  });
});
