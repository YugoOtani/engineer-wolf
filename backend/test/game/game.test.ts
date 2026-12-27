import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Area } from '../../src/game/areas.ts';
import { Game, newPlayer, type Player } from '../../src/game/game.ts';
import { DEFAULT_SPRINT_COUNT as SPRINT_COUNT } from '../../src/game/settings.ts';
import { enterDevelopment, enterRetro } from './helpers.ts';

function player(n: number): Player {
  return newPlayer(`player-${n}`, `プレイヤー${n}`, `token-${n}`);
}

/** ホストと、ほかに (count - 1) 人が参加したゲーム。乱数は 0 に固定する */
function gameWith(count: number): Game {
  const game = new Game('ABC234', player(1), () => 0);
  for (let n = 2; n <= count; n++) assert.ok(game.join(player(n)).ok);
  return game;
}

describe('§8 ゲームの準備', () => {
  describe('参加（§8-1）', () => {
    it('参加すると、参加した人の gameId、playerId、token が返り、プレイヤーに加わる', () => {
      const game = gameWith(1);
      assert.deepEqual(game.join(player(2)), {
        ok: true,
        value: { gameId: 'ABC234', playerId: 'player-2', token: 'token-2' },
      });
      assert.deepEqual(game.players.map((p) => p.id), ['player-1', 'player-2']);
    });

    it('同じ名前の人がいると参加できない', () => {
      const game = gameWith(1);
      const result = game.join({ ...player(2), name: 'プレイヤー1' });
      assert.deepEqual(result, { ok: false, error: '同じ名前の人がすでに参加しています' });
      assert.equal(game.players.length, 1);
    });

    it('始まったゲームには参加できない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.join(player(4)), { ok: false, error: 'ゲームはすでに始まっています' });
      assert.equal(game.players.length, 3);
    });
  });

  describe('退出', () => {
    it('開始前なら抜けられ、参加者から外れる', () => {
      const game = gameWith(3);
      assert.deepEqual(game.leave('player-2'), { ok: true, value: undefined });
      assert.deepEqual(game.players.map((p) => p.id), ['player-1', 'player-3']);
      assert.equal(game.hostId, 'player-1');
    });

    it('ホストが抜けると、残った人のうち最も早く参加した人がホストになる', () => {
      const game = gameWith(3);
      assert.ok(game.leave('player-1').ok);
      assert.equal(game.hostId, 'player-2');
    });

    it('最後の1人が抜けると、参加者は0人になる', () => {
      const game = gameWith(1);
      assert.ok(game.leave('player-1').ok);
      assert.equal(game.players.length, 0);
    });

    it('抜けた人は、同じ名前でまた参加できる', () => {
      const game = gameWith(2);
      assert.ok(game.leave('player-2').ok);
      assert.ok(game.join({ ...player(4), name: 'プレイヤー2' }).ok);
    });

    it('始まったあとは抜けられない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.leave('player-2'), { ok: false, error: 'ゲームが始まったあとは抜けられません' });
      assert.equal(game.players.length, 3);
    });

    it('参加していない人は抜けられない', () => {
      const game = gameWith(2);
      assert.deepEqual(game.leave('player-9'), { ok: false, error: 'このゲームに参加していません' });
      assert.equal(game.players.length, 2);
    });
  });

  describe('本人の確認', () => {
    it('playerId と token が合えば、そのプレイヤーが返る', () => {
      const result = gameWith(2).authenticate('player-2', 'token-2');
      assert.ok(result.ok);
      assert.equal(result.value.id, 'player-2');
    });

    it('token が違う、または他人の token なら失敗する', () => {
      const game = gameWith(2);
      assert.equal(game.authenticate('player-2', 'wrong').ok, false);
      assert.equal(game.authenticate('player-2', 'token-1').ok, false);
    });

    it('このゲームにいない playerId なら失敗する', () => {
      assert.equal(gameWith(2).authenticate('player-9', 'token-9').ok, false);
    });
  });

  describe('開始', () => {
    it('始めると、必要工数が決まり、進捗とバグが0になる（§8-2、§8-6）', () => {
      const game = gameWith(3);
      assert.equal(game.areas.length, 0);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(
        game.areas.map((a) => [a.required, a.done, a.bugs]),
        [
          [5, 0, 0],
          [5, 0, 0],
          [4, 0, 0],
        ],
      );
    });

    it('始めると、全員に初期手札3枚とマージ権限が配られ、第1スプリントになる（§8-4、§8-5、§8-7）', () => {
      const game = gameWith(3);
      assert.ok(game.players.every((p) => p.hand.length === 0 && !p.canMerge));
      assert.ok(game.start('player-1').ok);
      assert.ok(game.players.every((p) => p.hand.length === 3 && p.canMerge));
      assert.equal(game.sprint, 1);
    });

    it('ホストが始めると、全員に役職が割り当てられ、PM選出に入る（§8-3、§8-7）', () => {
      const game = gameWith(3);
      assert.deepEqual(game.start('player-1'), { ok: true, value: undefined });
      assert.equal(game.phase, 'ELECTION');
      // 乱数 0 のとき、3人目が産業スパイになる（roles.test.ts）
      assert.deepEqual(game.players.map((p) => p.role), ['ENGINEER', 'ENGINEER', 'SPY']);
    });

    it('ホスト以外は始められない', () => {
      const game = gameWith(3);
      assert.deepEqual(game.start('player-2'), { ok: false, error: 'ゲームを始められるのはホストだけです' });
      assert.equal(game.phase, 'LOBBY');
      assert.ok(game.players.every((p) => p.role === undefined));
    });

    it('人数が足りないと始められない', () => {
      const game = gameWith(2);
      assert.deepEqual(game.start('player-1'), { ok: false, error: '3人以上集まると始められます' });
      assert.equal(game.phase, 'LOBBY');
    });

    it('2回は始められない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.start('player-1'), { ok: false, error: 'ゲームはすでに始まっています' });
    });
  });
});

describe('開始前の設定', () => {
  const custom = { sprintCount: 2, required: { FRONTEND: 2, BACKEND: 3, INFRA: 4 }, roles: { SPY: 1, QA: 1 } };

  it('ホストが決めたスプリント数・必要工数・役職の人数で始まる', () => {
    const game = gameWith(4);
    assert.ok(game.configure('player-1', custom).ok);
    assert.ok(game.start('player-1').ok);
    assert.deepEqual(game.areas.map((a) => a.required), [2, 3, 4]);
    assert.deepEqual(game.players.map((p) => p.role).sort(), ['ENGINEER', 'ENGINEER', 'QA', 'SPY']);
    for (let i = 0; i < 2; i++) {
      enterDevelopment(game);
      for (const p of game.players) assert.ok(game.command(p, { kind: 'PASS' }).ok);
      enterRetro(game);
      for (const p of game.players) assert.ok(game.markReady(p.id).ok);
    }
    assert.equal(game.phase, 'FINISHED');
  });

  it('ホスト以外と、始まったあとは設定を変えられない', () => {
    const game = gameWith(3);
    assert.deepEqual(game.configure('player-2', custom), { ok: false, error: '設定を変えられるのはホストだけです' });
    assert.ok(game.start('player-1').ok);
    assert.deepEqual(game.configure('player-1', custom), { ok: false, error: 'ゲームはすでに始まっています' });
  });

  it('役職の人数の合計が参加人数を超えていると始められない', () => {
    const game = gameWith(3);
    assert.ok(game.configure('player-1', { ...custom, roles: { SPY: 2, QA: 2 } }).ok);
    assert.deepEqual(game.start('player-1'), { ok: false, error: '役職の人数の合計が参加人数を超えています' });
    assert.equal(game.phase, 'LOBBY');
  });
});

describe('§9 Phase 4 開発フェーズ', () => {
  function startedGame(): Game {
    const game = gameWith(3);
    assert.ok(game.start('player-1').ok);
    enterDevelopment(game);
    return game;
  }

  it('手札からカードを出すと、手札から1枚減り、選んだ行動と実行される行動が記録される', () => {
    const game = startedGame();
    const action = { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false } as const;
    assert.deepEqual(game.submit('player-1', action), { ok: true, value: undefined });

    const me = game.players[0]!;
    assert.equal(me.hand.length, 2);
    // クラッカーがいないので、選んだ行動がそのまま実行される
    assert.deepEqual(me.submission, { chosen: action, executed: action, handIndex: 0 });
  });

  it('1スプリントに出せるのは1枚だけ', () => {
    const game = startedGame();
    assert.ok(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false }), {
      ok: false,
      error: 'このスプリントのカードはもう出しています',
    });
    assert.equal(game.players[0]!.hand.length, 2);
    assert.deepEqual(game.players[0]!.submission?.chosen, { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false });
  });

  it('手札にないカードは出せない', () => {
    const game = startedGame();
    game.players[0]!.hand = [];
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }), {
      ok: false,
      error: 'そのカードは手札にありません',
    });
    assert.equal(game.players[0]!.submission, undefined);
  });

  it('始まる前は出せない', () => {
    const game = gameWith(3);
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }), {
      ok: false,
      error: 'いまはカードを出せません',
    });
  });

  it('参加していない人は出せない', () => {
    const game = startedGame();
    assert.equal(game.submit('player-9', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok, false);
  });
});

describe('§5.7 産業スパイ', () => {
  function startedGame(): Game {
    const game = gameWith(3);
    assert.ok(game.start('player-1').ok);
    // 乱数 0 のとき、3人目が産業スパイ
    assert.equal(game.players[2]!.role, 'SPY');
    enterDevelopment(game);
    return game;
  }

  it('産業スパイは、意図的なバグ混入を選べる', () => {
    const game = startedGame();
    assert.ok(game.submit('player-3', { card: 'IMPLEMENT', area: 'INFRA', injectBug: true }).ok);
    assert.equal(game.players[2]!.submission?.chosen.injectBug, true);
  });

  it('産業スパイでも、選ばなくてよい', () => {
    const game = startedGame();
    assert.ok(game.submit('player-3', { card: 'IMPLEMENT', area: 'INFRA', injectBug: false }).ok);
  });

  it('エンジニアは意図的なバグ混入を選べず、カードも手札に残る', () => {
    const game = startedGame();
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'INFRA', injectBug: true }), {
      ok: false,
      error: '意図的なバグ混入は産業スパイだけが選べます',
    });
    assert.equal(game.players[0]!.hand.length, 3);
    assert.equal(game.players[0]!.submission, undefined);
  });
});

/**
 * 3人で始めたゲームと、それ以降の乱数を変える関数。
 * 始めるときの乱数は 0 なので、3人目（player-3）が産業スパイになる
 */
function controlledGame() {
  let value = 0;
  const game = new Game('ABC234', player(1), () => value);
  for (let n = 2; n <= 3; n++) assert.ok(game.join(player(n)).ok);
  assert.ok(game.start('player-1').ok);
  enterDevelopment(game);
  return { game, setRandom: (v: number) => (value = v) };
}

/** 全員が、参加した順に areas[i] へ通常実装を出す（CI/CD まで進み、レトロスペクティブに入る）。injectBug はスパイ（player-3）の分 */
function submitAll(game: Game, areas: [Area, Area, Area], injectBug = false) {
  if (game.phase === 'ELECTION') enterDevelopment(game);
  game.players.forEach((p, i) => {
    const result = game.submit(p.id, { card: 'IMPLEMENT', area: areas[i]!, injectBug: p.role === 'SPY' && injectBug });
    assert.ok(result.ok, result.ok ? '' : result.error);
  });
  enterRetro(game);
}

/** 全員が準備完了にする（レトロスペクティブを終え、スプリントを終える） */
function readyAll(game: Game) {
  for (const p of game.players) assert.ok(game.markReady(p.id).ok);
}

/** 1スプリントを最後まで進める。全員がカードを出し、振り返りを終える */
function playSprint(game: Game, areas: [Area, Area, Area], injectBug = false) {
  submitAll(game, areas, injectBug);
  readyAll(game);
}

describe('§9 Phase 5 CI/CD', () => {
  it('全員が出すまでは処理しない', () => {
    const { game } = controlledGame();
    assert.ok(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    assert.equal(game.areas[0]!.done, 0);
    assert.equal(game.commits.length, 0);
    assert.equal(game.sprint, 1);
  });

  it('全員が出したら、実行される行動ごとに進捗が進み、提出順にコミットが残る', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    // 参加順とは異なる順番で提出する
    for (const [id, area] of [
      ['player-3', 'INFRA'],
      ['player-1', 'FRONTEND'],
      ['player-2', 'FRONTEND'],
    ] as const) {
      assert.ok(game.submit(id, { card: 'IMPLEMENT', area, injectBug: false }).ok);
    }
    enterRetro(game);

    assert.deepEqual(
      game.areas.map((a) => [a.done, a.bugs]),
      [
        [2, 0],
        [0, 0],
        [1, 0],
      ],
    );
    assert.deepEqual(
      game.commits.map((c) => [c.id, c.sprint, c.playerId, c.area, c.progress, c.bug]),
      [
        [1, 1, 'player-3', 'INFRA', 1, false],
        [2, 1, 'player-1', 'FRONTEND', 1, false],
        [3, 1, 'player-2', 'FRONTEND', 1, false],
      ],
    );
  });

  it('処理するのは選んだ行動ではなく、実行される行動（クラッカーが書き換えたあと）', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    assert.ok(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    assert.ok(game.submit('player-2', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    // CI/CD に渡る実行行動を、このテストでは直接差し替える。
    game.players[1]!.submission!.executed = { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false };
    assert.ok(game.submit('player-3', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    enterRetro(game);

    assert.deepEqual(
      game.areas.map((a) => a.done),
      [2, 1, 0],
    );
  });

  it('乱数でバグが発生すると、その領域のバグが増え、コミットに記録される', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0);
    submitAll(game, ['FRONTEND', 'BACKEND', 'BACKEND']);
    assert.deepEqual(
      game.areas.map((a) => a.bugs),
      [1, 2, 0],
    );
    assert.ok(game.commits.every((c) => c.bug && !c.intentional));
  });

  it('産業スパイが意図的にバグを入れると、そのコミットにバグと意図的であることが記録される（§5.7）', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    submitAll(game, ['FRONTEND', 'BACKEND', 'INFRA'], true);
    assert.deepEqual(
      game.areas.map((a) => a.bugs),
      [0, 0, 1],
    );
    assert.deepEqual(
      game.commits.map((c) => [c.bug, c.intentional]),
      [
        [false, false],
        [false, false],
        [true, true],
      ],
    );
  });
});

describe('§9 Phase 6 レトロスペクティブ', () => {
  function retroGame() {
    const controlled = controlledGame();
    controlled.setRandom(0.39);
    submitAll(controlled.game, ['FRONTEND', 'FRONTEND', 'INFRA']);
    return controlled.game;
  }

  it('全員がカードを出すと、CI/CD のあとレトロスペクティブに入る。まだ次のスプリントには進まず、手札も補充しない', () => {
    const game = retroGame();
    assert.equal(game.phase, 'RETRO');
    assert.equal(game.sprint, 1);
    assert.equal(game.commits.length, 3);
    assert.ok(game.players.every((p) => p.hand.length === 2 && !p.ready));
  });

  it('CI/CD を終えた時点の進捗が、スプリントごとに残る', () => {
    const game = retroGame();
    readyAll(game);
    submitAll(game, ['BACKEND', 'BACKEND', 'BACKEND']);
    assert.deepEqual(game.progress, [
      {
        sprint: 1,
        areas: [
          { area: 'FRONTEND', done: 2 },
          { area: 'BACKEND', done: 0 },
          { area: 'INFRA', done: 1 },
        ],
      },
      {
        sprint: 2,
        areas: [
          { area: 'FRONTEND', done: 2 },
          { area: 'BACKEND', done: 3 },
          { area: 'INFRA', done: 1 },
        ],
      },
    ]);
  });

  it('レトロスペクティブ中はカードを出せない', () => {
    const game = retroGame();
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }), {
      ok: false,
      error: 'いまはカードを出せません',
    });
  });

  it('準備完了にすると記録され、全員がそろうまでは次に進まない', () => {
    const game = retroGame();
    assert.deepEqual(game.markReady('player-1'), { ok: true, value: undefined });
    assert.ok(game.markReady('player-2').ok);
    assert.deepEqual(game.players.map((p) => p.ready), [true, true, false]);
    assert.equal(game.phase, 'RETRO');
  });

  it('準備完了は何度押してもよい', () => {
    const game = retroGame();
    assert.ok(game.markReady('player-1').ok);
    assert.ok(game.markReady('player-1').ok);
    assert.equal(game.players[0]!.ready, true);
    assert.equal(game.phase, 'RETRO');
  });

  it('準備完了は取り消せる', () => {
    const game = retroGame();
    assert.ok(game.markReady('player-1').ok);
    assert.deepEqual(game.cancelReady('player-1'), { ok: true, value: undefined });
    assert.equal(game.players[0]!.ready, false);
    assert.ok(game.markReady('player-2').ok);
    assert.ok(game.markReady('player-3').ok);
    assert.equal(game.phase, 'RETRO');
  });

  it('レトロスペクティブ以外では、準備完了にも取り消しにもできない', () => {
    const { game } = controlledGame();
    const error = { ok: false, error: 'いまは振り返りの時間ではありません' };
    assert.deepEqual(game.markReady('player-1'), error);
    assert.deepEqual(game.cancelReady('player-1'), error);
    assert.equal(game.players[0]!.ready, false);
  });

  it('参加していない人は準備完了にできない', () => {
    const game = retroGame();
    assert.deepEqual(game.markReady('player-9'), { ok: false, error: 'このゲームに参加していません' });
  });
});

describe('§9 Phase 7 スプリント終了', () => {
  it('全員が準備完了にすると、次のスプリントに進み、手札が3枚に戻り、提出と準備完了が消える', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);

    assert.equal(game.sprint, 2);
    assert.equal(game.phase, 'ELECTION');
    assert.ok(game.players.every((p) => p.hand.length === 3 && p.submission === undefined && !p.ready));
  });

  it('補充で引いたカードを、次のスプリントの始めに本人に見せるため残す', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);

    // 1枚出したので1枚だけ引く。引いたカードは手札の最後に入る
    assert.ok(game.players.every((p) => p.drawn?.length === 1 && p.hand.at(-1) === p.drawn[0]));
  });

  it('次のスプリントでまたカードを出せ、コミットに新しいスプリント番号が付く', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);
    assert.deepEqual(
      game.commits.map((c) => [c.id, c.sprint]),
      [
        [1, 1],
        [2, 1],
        [3, 1],
        [4, 2],
        [5, 2],
        [6, 2],
      ],
    );
  });
});

describe('§12 リリース判定', () => {
  /** 最終スプリントの手前まで、バグなしで進める */
  function beforeLastSprint() {
    const controlled = controlledGame();
    controlled.setRandom(0.39);
    for (const area of controlled.game.areas) area.required = SPRINT_COUNT;
    for (let i = 1; i < SPRINT_COUNT; i++) playSprint(controlled.game, ['FRONTEND', 'BACKEND', 'INFRA']);
    assert.equal(controlled.game.sprint, SPRINT_COUNT);
    enterDevelopment(controlled.game);
    return controlled;
  }

  it('最終スプリントが終わるまでは、終わらない', () => {
    const { game } = beforeLastSprint();
    assert.equal(game.phase, 'DEVELOPMENT');
    assert.equal(game.winner, undefined);
  });

  it('最終スプリントでも、CI/CD のあとはレトロスペクティブに入る', () => {
    const { game } = beforeLastSprint();
    submitAll(game, ['FRONTEND', 'BACKEND', 'INFRA']);
    assert.equal(game.phase, 'RETRO');
    assert.equal(game.winner, undefined);
  });

  it('最終スプリントの振り返りを終えると、リリース判定をして終わる。必要工数を消化しバグがなければ自社陣営の勝ち', () => {
    const { game } = beforeLastSprint();
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);
    assert.equal(game.phase, 'FINISHED');
    assert.equal(game.sprint, SPRINT_COUNT);
    assert.equal(game.winner, 'COMPANY');
  });

  it('最後にバグが入ると産業スパイ陣営の勝ち', () => {
    const { game } = beforeLastSprint();
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA'], true);
    assert.equal(game.winner, 'SPIES');
  });

  it('必要工数を消化できていなければ産業スパイ陣営の勝ち', () => {
    const { game, setRandom } = controlledGame();
    setRandom(0.39);
    game.areas[0]!.required = SPRINT_COUNT * game.players.length;
    for (let i = 1; i <= SPRINT_COUNT; i++) playSprint(game, ['FRONTEND', 'FRONTEND', 'FRONTEND']);
    assert.equal(game.phase, 'FINISHED');
    assert.equal(game.winner, 'SPIES');
  });

  it('終わったあとはカードを出せない', () => {
    const { game } = beforeLastSprint();
    playSprint(game, ['FRONTEND', 'BACKEND', 'INFRA']);
    assert.deepEqual(game.submit('player-1', { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false }), {
      ok: false,
      error: 'いまはカードを出せません',
    });
  });
});
