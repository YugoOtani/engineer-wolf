import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Game, newPlayer, type Player } from '../../src/game/game.ts';
import { DEFAULT_SPRINT_COUNT as SPRINT_COUNT } from '../../src/game/settings.ts';
import { privateView, sharedView } from '../../src/game/view.ts';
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

function startedGame(count: number, minimumRequired = 0): Game {
  const game = gameWith(count);
  assert.ok(game.start('player-1').ok);
  enterDevelopment(game);
  for (const area of game.areas) area.required = Math.max(area.required, minimumRequired);
  return game;
}

/** 名前を除いたところに、その文字列が出てこないことを確かめる（名前は参加者が自由に付けるので除く） */
function assertNotIncluded(view: unknown, secrets: string[]) {
  // 役職の構成（settings）は全員に公開するので除く
  const json = JSON.stringify(view, (key, value: unknown) => (key === 'name' || key === 'settings' ? undefined : value));
  for (const secret of secrets) assert.ok(!json.includes(secret), `${secret} が含まれている: ${json}`);
}

const ROLES = ['ENGINEER', 'SPY'];

/** 全員が参加した順に通常実装を出す（レトロスペクティブに入る）。産業スパイ（乱数 0 のときは3人目）は意図的にバグを入れる */
function submitAll(game: Game) {
  if (game.phase === 'ELECTION') enterDevelopment(game);
  game.players.forEach((p, i) => {
    const area = (['FRONTEND', 'BACKEND', 'INFRA'] as const)[i % 3]!;
    assert.ok(game.submit(p.id, { card: 'IMPLEMENT', area, injectBug: p.role === 'SPY' }).ok);
  });
  enterRetro(game);
}

/** 全員がカードを出し、振り返りを終えて、スプリントを終える */
function playSprint(game: Game) {
  submitAll(game);
  for (const p of game.players) assert.ok(game.markReady(p.id).ok);
}

/** 最後まで遊んで終わったゲーム。乱数 0 なので、すべての実装でバグが入る */
function finishedGame(count: number): Game {
  const game = startedGame(count, SPRINT_COUNT);
  for (let i = 0; i < SPRINT_COUNT; i++) playSprint(game);
  assert.equal(game.phase, 'FINISHED');
  return game;
}

/** だれもつながっていない */
const NONE: ReadonlySet<string> = new Set();

describe('§10 情報の公開範囲', () => {
  describe('共有データ（全員に同じ内容）', () => {
    it('ゲームID、進行段階、ホスト、参加した順の参加者の名前が見える', () => {
      assert.deepEqual(sharedView(gameWith(2), NONE), {
        gameId: 'ABC234',
        phase: 'LOBBY',
        hostId: 'player-1',
        sprint: 0,
        sprintCount: 8,
        turn: 0,
        revision: 0,
        deadline: null,
        pmId: null,
        settings: {
          sprintCount: 8,
          required: [
            { area: 'FRONTEND', required: 3 },
            { area: 'BACKEND', required: 3 },
            { area: 'INFRA', required: 3 },
          ],
          customRequired: false,
          roles: [{ role: 'ENGINEER', count: 1 }, { role: 'SPY', count: 1 }],
          customRoles: false,
        },
        management: null,
        resolution: null,
        election: null,
        voteResult: null,
        mergeHistory: [],
        chat: [],
        players: [
          { id: 'player-1', name: 'プレイヤー1', connected: false, canMerge: false, submitted: false, ready: false },
          { id: 'player-2', name: 'プレイヤー2', connected: false, canMerge: false, submitted: false, ready: false },
        ],
        areas: [],
        commits: [],
        progress: [],
        result: null,
      });
    });

    it('いまつながっている人には connected が付く', () => {
      const view = sharedView(gameWith(3), new Set(['player-1', 'player-3']));
      assert.deepEqual(
        view.players.map((p) => p.connected),
        [true, false, true],
      );
    });

    it('始まったら進行段階が開発フェーズになり、スプリント、マージ権限、開発領域の進捗と必要工数が見える', () => {
      const view = sharedView(startedGame(3), NONE);
      assert.equal(view.phase, 'DEVELOPMENT');
      assert.equal(view.sprint, 1);
      assert.ok(view.players.every((p) => p.canMerge && !p.submitted));
      assert.deepEqual(view.areas, [
        { area: 'FRONTEND', required: 5, done: 0 },
        { area: 'BACKEND', required: 5, done: 0 },
        { area: 'INFRA', required: 4, done: 0 },
      ]);
    });

    it('カードの提出とパスを submitted に数え、選択内容は公開しない（§9 Phase 4）', () => {
      const game = startedGame(3);
      // 乱数 0 のとき、3人目が産業スパイ
      assert.ok(game.submit('player-3', { card: 'IMPLEMENT', area: 'INFRA', injectBug: true }).ok);
      assert.ok(game.command(game.players[0]!, { kind: 'PASS' }).ok);
      const view = sharedView(game, NONE);

      assert.deepEqual(
        view.players.map((p) => p.submitted),
        [true, false, true],
      );
      assertNotIncluded(view.players, ['IMPLEMENT', 'INFRA']);
      assertNotIncluded(view, ['injectBug', 'IMPLEMENT']);
    });

    it('残存バグ数を含まない（§3、§10）', () => {
      const game = startedGame(3);
      game.areas[0]!.bugs = 2;
      assertNotIncluded(sharedView(game, NONE), ['bugs']);
    });

    it('CI/CD のあと、コミットの番号・スプリント・使った人・カード・作業対象が見え、進捗の増分は含まない（§10）', () => {
      const game = startedGame(3);
      playSprint(game);
      assert.deepEqual(sharedView(game, NONE).commits, [
        { id: 1, sprint: 1, playerId: 'player-1', card: 'IMPLEMENT', area: 'FRONTEND' },
        { id: 2, sprint: 1, playerId: 'player-2', card: 'IMPLEMENT', area: 'BACKEND' },
        { id: 3, sprint: 1, playerId: 'player-3', card: 'IMPLEMENT', area: 'INFRA' },
      ]);
    });

    it('振り返り（§9 Phase 6）では、準備完了にした人と、スプリントごとの CI/CD を終えた時点の進捗が見える', () => {
      const game = startedGame(3);
      submitAll(game);
      assert.ok(game.markReady('player-2').ok);
      const view = sharedView(game, NONE);
      assert.equal(view.phase, 'RETRO');
      assert.deepEqual(
        view.players.map((p) => p.ready),
        [false, true, false],
      );
      assert.deepEqual(view.progress, [
        {
          sprint: 1,
          areas: [
            { area: 'FRONTEND', done: 1 },
            { area: 'BACKEND', done: 1 },
            { area: 'INFRA', done: 1 },
          ],
        },
      ]);
    });

    it('最終スプリントの振り返りでも、コミットでバグが入ったか、意図的なバグ混入か、残存バグ数、役職を含まない', () => {
      const game = startedGame(3, SPRINT_COUNT);
      for (let i = 1; i < SPRINT_COUNT; i++) playSprint(game);
      submitAll(game);
      assert.equal(game.phase, 'RETRO');
      const view = sharedView(game, NONE);
      assert.equal(view.result, null);
      assertNotIncluded(view, ['bug', 'intentional', ...ROLES]);
    });

    it('終わるまでは、コミットでバグが入ったか、意図的なバグ混入か、残存バグ数、役職を含まない', () => {
      const game = startedGame(3, SPRINT_COUNT);
      for (let i = 1; i < SPRINT_COUNT; i++) playSprint(game);
      const view = sharedView(game, NONE);
      assert.equal(view.result, null);
      assertNotIncluded(view, ['bug', 'intentional', ...ROLES]);
    });

    it('終わったら、勝った陣営、全員の役職と陣営、残存バグ数、バグの発生履歴が見える（§12）', () => {
      const result = sharedView(finishedGame(3), NONE).result;
      assert.ok(result);
      assert.equal(result.winner, 'SPIES');
      assert.deepEqual(result.players, [
        { id: 'player-1', role: 'ENGINEER', team: 'COMPANY' },
        { id: 'player-2', role: 'ENGINEER', team: 'COMPANY' },
        { id: 'player-3', role: 'SPY', team: 'SPIES' },
      ]);
      assert.deepEqual(result.areas, [
        { area: 'FRONTEND', bugs: SPRINT_COUNT },
        { area: 'BACKEND', bugs: SPRINT_COUNT },
        { area: 'INFRA', bugs: SPRINT_COUNT },
      ]);
      assert.equal(result.bugs.length, SPRINT_COUNT * 3);
      assert.deepEqual(result.bugs.slice(0, 3), [
        { commitId: 1, intentional: false },
        { commitId: 2, intentional: false },
        { commitId: 3, intentional: true },
      ]);
    });

    it('終わったあとも、誰の token も含まない', () => {
      const game = finishedGame(3);
      assertNotIncluded(sharedView(game, NONE), game.players.map((p) => p.token));
    });

    it('誰の手札も含まない', () => {
      assertNotIncluded(sharedView(startedGame(3), NONE), ['IMPLEMENT', 'hand']);
    });

    it('誰の token も含まない', () => {
      const game = startedGame(3);
      assertNotIncluded(sharedView(game, NONE), game.players.map((p) => p.token));
    });

    it('始まったあとも、誰の役職も含まない', () => {
      assertNotIncluded(sharedView(startedGame(6), NONE), ROLES);
    });

    it('本人宛ての通知を含まない', () => {
      const game = startedGame(3);
      game.players[1]!.notices.push({ sprint: 1, message: '秘密の通知' });
      assertNotIncluded(sharedView(game, NONE), ['秘密の通知']);
    });
  });

  describe('個人データ（本人だけ）', () => {
    it('始まる前は役職がなく、通知もない', () => {
      const game = gameWith(3);
      assert.deepEqual(privateView(game, game.players[1]!), {
        revision: 0,
        role: null,
        specialty: null,
        notices: [],
        hand: [],
        drawn: [],
        submission: null,
        injectedCommitIds: [],
        confirmed: false,
        vote: null,
        passed: false,
        exchanged: false,
        managementTarget: null,
        crack: null,
      });
    });

    it('始まったら自分の手札が見え、出したカードは手札から消えて、選んだ行動として見える', () => {
      const game = startedGame(3);
      const me = game.players[0]!;
      assert.deepEqual(privateView(game, me).hand, ['IMPLEMENT', 'IMPLEMENT', 'IMPLEMENT']);
      assert.equal(privateView(game, me).submission, null);

      assert.ok(game.submit(me.id, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false }).ok);
      const view = privateView(game, me);
      assert.deepEqual(view.hand, ['IMPLEMENT', 'IMPLEMENT']);
      assert.deepEqual(view.submission, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false });
    });

    it('CI/CD のあとは、選んだ行動が消え、補充された手札が見える', () => {
      const game = startedGame(3);
      playSprint(game);
      const view = privateView(game, game.players[2]!);
      assert.equal(view.submission, null);
      assert.equal(view.hand.length, 3);
    });

    it('他人が出したカードと作業対象は見えない', () => {
      const game = startedGame(3);
      assert.ok(game.submit('player-3', { card: 'IMPLEMENT', area: 'INFRA', injectBug: true }).ok);
      const view = privateView(game, game.players[0]!);
      assert.equal(view.submission, null);
      assertNotIncluded(view, ['INFRA', 'true']);
    });

    it('始まったら自分の役職が見える', () => {
      const game = startedGame(3);
      for (const me of game.players) {
        assert.equal(privateView(game, me).role, me.role);
      }
    });

    it('自分宛ての通知だけが見える', () => {
      const game = startedGame(3);
      game.players[0]!.notices.push({ sprint: 1, message: 'ホスト宛て' });
      game.players[1]!.notices.push({ sprint: 1, message: 'プレイヤー2宛て' });
      assert.deepEqual(privateView(game, game.players[1]!).notices, [{ sprint: 1, message: 'プレイヤー2宛て' }]);
    });

    it('他人の ID、token、役職を含まない', () => {
      const game = startedGame(6);
      const me = game.players[2]!;
      const view = privateView(game, me);
      const others = game.players.filter((p) => p.id !== me.id);

      assertNotIncluded(view, others.flatMap((p) => [p.id, p.token]));
      // 役職は自分の1つだけ
      assertNotIncluded({ ...view, role: undefined }, ROLES);
    });

    it('自分が意図的にバグを混入したコミットの番号が、スプリントをまたいで見える（§5.7）', () => {
      const game = startedGame(3);
      // 乱数 0 のとき、3人目が産業スパイ。コミットは参加した順なので、3番と6番が産業スパイの分
      playSprint(game);
      playSprint(game);
      assert.deepEqual(privateView(game, game.players[2]!).injectedCommitIds, [3, 6]);
    });

    it('他人の意図的なバグ混入は見えない。乱数で入ったバグも、自分のコミットだと分からない', () => {
      const game = startedGame(3);
      // 乱数 0 なので、エンジニアのコミットにもバグが入る
      playSprint(game);
      for (const me of game.players.slice(0, 2)) {
        assert.deepEqual(privateView(game, me).injectedCommitIds, []);
      }
    });

    it('自分の token も返さない（知っている値でも、レスポンスに載せる理由がない）', () => {
      const game = startedGame(3);
      assertNotIncluded(privateView(game, game.players[0]!), ['token-1']);
    });
  });
});

describe('§10 情報の公開範囲（チャット・管理・構成）', () => {
  it('全員向けのメッセージは共有データで公開する', () => {
    const game = startedGame(3);
    const p1 = game.players[0]!;
    assert.ok(game.command(p1, { kind: 'CHAT', message: '全員へ' }).ok);

    assert.deepEqual(sharedView(game, NONE).chat, [{ id: 1, playerId: p1.id, message: '全員へ' }]);
  });

  it('管理フェーズでは確定した人数だけを出し、誰が確定したかは出さない', () => {
    const game = gameWith(3);
    assert.ok(game.start('player-1').ok);
    for (const p of game.players) assert.ok(game.command(p, { kind: 'VOTE', target: 'player-1' }).ok);
    for (const p of game.players) assert.ok(game.command(p, { kind: 'READY' }).ok);
    assert.equal(game.phase, 'MANAGEMENT');
    assert.ok(game.command(game.players[1]!, { kind: 'MANAGE' }).ok);

    const view = sharedView(game, NONE);
    assert.deepEqual(view.management, { confirmedCount: 1 });
    assert.deepEqual(view.players.map((p) => p.ready), [false, false, false]);
  });

  it('開発の確定では提出済みの人数と区別し、確定した人数だけを出す', () => {
    const game = startedGame(3);
    for (const player of game.players) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    assert.equal(game.phase, 'RESOLUTION');
    assert.deepEqual(sharedView(game, NONE).resolution, { confirmedCount: 0 });
    assert.ok(game.command(game.players[1]!, { kind: 'READY' }).ok);

    const view = sharedView(game, NONE);
    assert.deepEqual(view.resolution, { confirmedCount: 1 });
    assert.deepEqual(view.players.map((p) => p.ready), [false, false, false]);
  });

  it('役職の構成は人数だけで、誰がどの役職かを含まない', () => {
    const game = startedGame(3);
    const json = JSON.stringify(sharedView(game, NONE).settings);
    for (const p of game.players) assert.ok(!json.includes(p.id));
  });
});
