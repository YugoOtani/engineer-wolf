// ルール（src/game/game.ts）のテスト。RULE.md の節番号を見出しに付けている。

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Game, GameError } from '../src/game/game.ts';
import { calcRequiredEffort } from '../src/game/rules.ts';
import { ALWAYS_BUG, NEVER_BUG, SIX_ROLES, allReady, playDevelopment, setHand, startGame } from './helpers.ts';

describe('§8 ゲームの準備', () => {
  it('6人・8スプリントなら必要工数は全体28を10/9/9に分ける', () => {
    assert.deepEqual(calcRequiredEffort(6, 8), { frontend: 10, backend: 9, infra: 9 });
  });

  it('開始すると役職と手札3枚が配られ、スプリント1のプランニングになる', () => {
    const game = new Game({ id: 'test' });
    for (let i = 1; i <= 6; i++) game.addPlayer(`プレイヤー${i}`);
    game.start('p1', { sprintCount: 8 });

    assert.equal(game.phase, 'PLANNING');
    assert.equal(game.sprint, 1);
    assert.equal(game.players.filter((p) => p.role === 'SPY').length, 2);
    for (const player of game.players) assert.equal(player.hand.length, 3);
  });

  it('ホスト以外は開始できない', () => {
    const game = new Game({ id: 'test' });
    for (let i = 1; i <= 6; i++) game.addPlayer(`プレイヤー${i}`);
    assert.throws(() => game.start('p2', { sprintCount: 8 }), { status: 403 });
  });
});

describe('§7 実装', () => {
  it('専門領域なら進捗+1の補正が付く（通常実装 +2、AI実装 +4）', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p1', ['NORMAL_IMPL']); // フロントエンドエンジニア
    setHand(game, 'p2', ['NORMAL_IMPL']); // バックエンドエンジニア
    setHand(game, 'p4', ['AI_IMPL']); // フルスタックエンジニア

    playDevelopment(game, {
      p1: { cardId: 'p1-0', area: 'frontend' }, // 専門: +2
      p2: { cardId: 'p2-0', area: 'infra' }, // 専門外: +1
      p4: { cardId: 'p4-0', area: 'backend' }, // 専門: +4
    });

    assert.equal(game.areas.frontend.done, 2);
    assert.equal(game.areas.infra.done, 1);
    assert.equal(game.areas.backend.done, 4);
  });

  it('消化済み工数は必要工数を超えない', () => {
    const game = startGame({ roles: SIX_ROLES, sprintCount: 1 }); // 6人・1スプリント → 各領域 1
    setHand(game, 'p4', ['AI_IMPL']);
    playDevelopment(game, { p4: { cardId: 'p4-0', area: 'frontend' } });

    assert.equal(game.areas.frontend.done, game.areas.frontend.required);
    assert.equal(game.commits.find((c) => c.playerId === 'p4')!.publicResult.progress, 1);
  });

  it('産業スパイが意図的な混入を選ぶと、確率に関係なくバグが1件入る', () => {
    const game = startGame({ roles: SIX_ROLES, rng: NEVER_BUG });
    setHand(game, 'p5', ['NORMAL_IMPL']);
    playDevelopment(game, { p5: { cardId: 'p5-0', area: 'frontend', sabotage: true } });

    assert.equal(game.areas.frontend.bugs, 1);
  });

  it('産業スパイ以外は意図的な混入を選べない', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p1', ['NORMAL_IMPL']);
    allReady(game);

    assert.throws(
      () => game.submitDevAction('p1', { cardId: 'p1-0', area: 'frontend', sabotage: true }),
      (error) => error instanceof GameError && error.status === 400,
    );
  });
});

describe('§9 Phase 5 CI/CD の処理順', () => {
  it('席順に関係なく 実装 → バグ修正 → テスト の順に処理する', () => {
    const game = startGame({ roles: SIX_ROLES, rng: ALWAYS_BUG });
    setHand(game, 'p1', ['TEST']);
    setHand(game, 'p2', ['BUG_FIX']);
    setHand(game, 'p3', ['NORMAL_IMPL']);

    playDevelopment(game, {
      p1: { cardId: 'p1-0', area: 'frontend' },
      p2: { cardId: 'p2-0', area: 'frontend' },
      p3: { cardId: 'p3-0', area: 'frontend' },
    });

    // 実装でバグが1件入り → 修正で0件になり → テストは0件と報告する
    const test = game.commits.find((c) => c.cardType === 'TEST')!;
    const fix = game.commits.find((c) => c.cardType === 'BUG_FIX')!;
    const impl = game.commits.find((c) => c.cardType === 'NORMAL_IMPL')!;
    assert.ok(impl.id < fix.id && fix.id < test.id);
    assert.equal(fix.publicResult.fixed, true);
    assert.equal(test.publicResult.bugCount, 0);
    assert.equal(game.phase, 'RETRO');
  });

  it('コードレビューは対象コミットがバグを生んだかを公開する', () => {
    const game = startGame({ roles: SIX_ROLES, rng: ALWAYS_BUG });
    setHand(game, 'p1', ['NORMAL_IMPL']);
    playDevelopment(game, { p1: { cardId: 'p1-0', area: 'frontend' } });
    const implCommit = game.commits.find((c) => c.cardType === 'NORMAL_IMPL')!;
    allReady(game); // RETRO → 次のスプリント

    setHand(game, 'p2', ['CODE_REVIEW']);
    playDevelopment(game, { p2: { cardId: 'p2-0', targetCommitId: implCommit.id } });

    const review = game.commits.find((c) => c.cardType === 'CODE_REVIEW')!;
    assert.equal(review.publicResult.foundBug, true);
  });
});

describe('§9 Phase 4 開発', () => {
  it('全員がそろうまでは出し直せる（最後の提出が使われる）', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p1', ['NORMAL_IMPL', 'TEST']);
    allReady(game);

    game.submitDevAction('p1', { cardId: 'p1-0', area: 'frontend' });
    game.submitDevAction('p1', { cardId: 'p1-1', area: 'backend' });
    for (const id of ['p2', 'p3', 'p4', 'p5', 'p6']) game.submitDevAction(id, { cardId: null });

    assert.equal(game.commits.find((c) => c.playerId === 'p1')!.cardType, 'TEST');
  });

  it('手札にないカードは出せない', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p1', ['NORMAL_IMPL']);
    allReady(game);

    assert.throws(() => game.submitDevAction('p1', { cardId: 'p2-0', area: 'frontend' }), { status: 400 });
  });

  it('使ったカードはスプリント終了時に補充され、手札が3枚に戻る', () => {
    const game = startGame({ roles: SIX_ROLES });
    setHand(game, 'p1', ['NORMAL_IMPL', 'TEST', 'TEST']);
    playDevelopment(game, { p1: { cardId: 'p1-0', area: 'frontend' } });
    assert.equal(game.getPlayer('p1')!.hand.length, 2);

    allReady(game); // RETRO → スプリント終了
    assert.equal(game.getPlayer('p1')!.hand.length, 3);
    assert.equal(game.sprint, 2);
  });
});

describe('§12 リリース判定', () => {
  it('全領域の工数を消化し、バグが0件なら自社陣営の勝利', () => {
    const game = startGame({ roles: SIX_ROLES, sprintCount: 1 }); // 各領域の必要工数は 1
    for (const id of ['p1', 'p2', 'p3']) setHand(game, id, ['NORMAL_IMPL']);
    playDevelopment(game, {
      p1: { cardId: 'p1-0', area: 'frontend' },
      p2: { cardId: 'p2-0', area: 'backend' },
      p3: { cardId: 'p3-0', area: 'infra' },
    });
    allReady(game);

    assert.equal(game.phase, 'FINISHED');
    assert.deepEqual(game.result, { winner: 'company', allDone: true, remainingBugs: 0 });
  });

  it('バグが1件でも残っていれば産業スパイ陣営の勝利', () => {
    const game = startGame({ roles: SIX_ROLES, sprintCount: 1 });
    for (const id of ['p1', 'p2', 'p3']) setHand(game, id, ['NORMAL_IMPL']);
    setHand(game, 'p5', ['NORMAL_IMPL']);
    playDevelopment(game, {
      p1: { cardId: 'p1-0', area: 'frontend' },
      p2: { cardId: 'p2-0', area: 'backend' },
      p3: { cardId: 'p3-0', area: 'infra' },
      p5: { cardId: 'p5-0', area: 'infra', sabotage: true },
    });
    allReady(game);

    assert.deepEqual(game.result, { winner: 'spy', allDone: true, remainingBugs: 1 });
  });

  it('工数が残っていれば産業スパイ陣営の勝利', () => {
    const game = startGame({ roles: SIX_ROLES, sprintCount: 1 });
    playDevelopment(game, {}); // 全員パス
    allReady(game);

    assert.equal(game.result?.winner, 'spy');
    assert.equal(game.result?.allDone, false);
  });
});
