import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Action } from '../../src/game/cards.ts';
import { drawCards } from '../../src/game/cards.ts';
import { Game, newPlayer, type Player } from '../../src/game/game.ts';
import type { Command } from '../../src/game/sprint.ts';
import { privateView, sharedView } from '../../src/game/view.ts';
import { enterDevelopment, enterRetro } from './helpers.ts';

const noConnections = new Set<string>();
const implement: Action = { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false };

function setup(count: number, random = () => 0.39) {
  const players = Array.from({ length: count }, (_, i) => newPlayer(`p${i}`, `参加者${i}`, `token-${i}`));
  const game = new Game('ABC234', players[0], random);
  for (const player of players.slice(1)) assert.ok(game.join(player).ok);
  assert.ok(game.start(players[0].id).ok);
  return { game, players };
}

function byRole(players: Player[], role: Player['role']): Player {
  const player = players.find((p) => p.role === role);
  assert.ok(player, role);
  return player;
}

function allCommand(game: Game, make: (player: Player) => Command): void {
  for (const player of game.players) {
    const result = game.command(player, make(player));
    assert.ok(result.ok, result.ok ? '' : result.error);
  }
}

describe('§7 カード抽選と §9 CI/CD', () => {
  it('必要工数を消化した領域に後続の実装は反映されず、テストは実行できる', () => {
    const { game, players } = setup(3);
    enterDevelopment(game);
    const spy = byRole(players, 'SPY');
    const [author, tester] = players.filter((player) => player !== spy);
    const target = game.areas.find(({ area }) => area === 'FRONTEND')!;
    target.done = target.required;
    spy.hand = ['AI_IMPLEMENT'];
    const sabotage = { card: 'AI_IMPLEMENT', area: 'FRONTEND', injectBug: true } as const;
    assert.equal(game.submit(spy.id, sabotage).ok, false);
    target.done -= 1;

    author.hand = ['IMPLEMENT'];
    tester.hand = ['TEST'];
    assert.ok(game.submit(author.id, implement).ok);
    assert.ok(game.submit(spy.id, sabotage).ok);
    assert.ok(game.submit(tester.id, { card: 'TEST', area: 'FRONTEND', injectBug: false }).ok);
    enterRetro(game);

    assert.equal(target.done, target.required);
    assert.equal(target.bugs, 0);
    assert.deepEqual(game.commits.find(({ playerId }) => playerId === spy.id)?.result,
      { kind: 'NOT_MERGED', reason: 'AREA_COMPLETE' });
    assert.equal(game.commits.at(-1)?.result?.kind, 'TEST');
  });

  it('共通の出現率の境界を使って5種類を配る', () => {
    const rolls = [0, 0.399, 0.4, 0.599, 0.6, 0.749, 0.75, 0.899, 0.9, 0.999];
    assert.deepEqual(drawCards(rolls.length, () => rolls.shift()!), [
      'IMPLEMENT', 'IMPLEMENT', 'AI_IMPLEMENT', 'AI_IMPLEMENT', 'TEST', 'TEST', 'FIX', 'FIX', 'REVIEW', 'REVIEW',
    ]);
  });

  it('提出順に処理し、テストはコミット時点の状態を記録してレビューは意図を伏せる', () => {
    const rolls = setup(6);
    const { game, players } = rolls;
    enterDevelopment(game);
    const qa = byRole(players, 'QA');
    const [author, repairer, reviewer] = players.filter((p) => p !== qa);
    game.commits.push({
      id: 1, sprint: 0, playerId: author.id, card: 'IMPLEMENT', area: 'FRONTEND',
      progress: 1, bug: true, intentional: true,
    });
    qa.hand = ['TEST'];
    author.hand = ['AI_IMPLEMENT'];
    repairer.hand = ['FIX'];
    reviewer.hand = ['REVIEW'];

    assert.ok(game.submit(qa.id, { card: 'TEST', area: 'FRONTEND', injectBug: false }).ok);
    assert.ok(game.submit(reviewer.id, { card: 'REVIEW', commitId: 1, injectBug: false }).ok);
    assert.ok(game.submit(repairer.id, { card: 'FIX', area: 'FRONTEND', injectBug: false }).ok);
    assert.ok(game.submit(author.id, { card: 'AI_IMPLEMENT', area: 'FRONTEND', injectBug: false }).ok);
    for (const player of players.filter((p) => !p.submission)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    enterRetro(game);

    const view = sharedView(game, noConnections);
    assert.deepEqual(view.commits.slice(1).map((commit) => commit.card), ['TEST', 'REVIEW', 'FIX', 'IMPLEMENT']);
    assert.deepEqual(view.commits[3].result, { kind: 'FIX', fixed: false });
    assert.deepEqual(view.commits[1].result, {
      kind: 'TEST', counts: game.areas.map(({ area }) => ({ area, bugs: 0 })),
    });
    assert.deepEqual(view.commits[2].result, { kind: 'REVIEW', commitId: 1, bug: true });
    assert.equal('intentional' in view.commits[0], false);
  });

  it('テストをコミット順で処理し、後続の修正前の残存バグ数を記録する', () => {
    const { game, players } = setup(6);
    enterDevelopment(game);
    const qa = byRole(players, 'QA');
    const repairer = players.find((p) => p !== qa)!;
    game.areas.find((state) => state.area === 'FRONTEND')!.bugs = 2;
    qa.hand = ['TEST'];
    repairer.hand = ['FIX'];

    assert.ok(game.submit(qa.id, { card: 'TEST', area: 'FRONTEND', injectBug: false }).ok);
    assert.ok(game.submit(repairer.id, { card: 'FIX', area: 'FRONTEND', injectBug: false }).ok);
    for (const player of players.filter((p) => !p.submission)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    enterRetro(game);

    const view = sharedView(game, noConnections);
    assert.deepEqual(view.commits.map((commit) => commit.card), ['TEST', 'FIX']);
    assert.deepEqual(view.commits[0].result, {
      kind: 'TEST', counts: game.areas.map(({ area }) => ({ area, bugs: area === 'FRONTEND' ? 2 : 0 })),
    });
    assert.deepEqual(view.commits[1].result, { kind: 'FIX', fixed: true });
    assert.equal(game.areas.find(({ area }) => area === 'FRONTEND')?.bugs, 1);
  });

  it('パスしても手札は消費せず、交換した札以外は持ち越す', () => {
    const { game, players } = setup(3);
    enterDevelopment(game);
    players[0].hand = ['FIX', 'TEST', 'REVIEW'];
    assert.ok(game.command(players[0], { kind: 'EXCHANGE', slot: 0 }).ok);
    assert.equal(game.command(players[0], { kind: 'EXCHANGE', slot: 1 }).ok, false);
    allCommand(game, () => ({ kind: 'PASS' }));
    assert.equal(game.phase, 'RESOLUTION');
    assert.ok(players.every((player) => player.passed));
    enterRetro(game);
    allCommand(game, () => ({ kind: 'READY' }));
    assert.deepEqual(players[0].hand, ['IMPLEMENT', 'TEST', 'REVIEW']);
  });
});

describe('§6 選挙・マージ権限', () => {
  it('同票の候補で1回再投票し、再び同票なら抽選する', () => {
    const { game, players } = setup(4);
    const targets = ['p0', 'p1', 'p0', 'p1'];
    for (const [i, player] of players.entries()) assert.ok(game.command(player, { kind: 'VOTE', target: targets[i] }).ok);
    assert.deepEqual(game.candidates, ['p0', 'p1']);
    assert.equal(game.runoff, true);
    assert.equal(game.command(players[0], { kind: 'VOTE', target: 'p2' }).ok, false);
    for (const [i, player] of players.entries()) assert.ok(game.command(player, { kind: 'VOTE', target: targets[i] }).ok);
    assert.equal(game.phase, 'PLANNING');
    assert.equal(game.pmId, 'p0');
  });

  it('投票が終わると、候補者ごとの得票数と選ばれたPMを全員に公開し、誰が誰に入れたかは出さない', () => {
    const { game, players } = setup(4);
    const targets = ['p1', 'p1', 'p1', 'p2'];
    for (const [i, player] of players.entries()) assert.ok(game.command(player, { kind: 'VOTE', target: targets[i] }).ok);
    const result = sharedView(game, noConnections).voteResult;
    assert.deepEqual(result, {
      runoff: false, pmId: 'p1', drawn: false,
      counts: [{ playerId: 'p0', votes: 0 }, { playerId: 'p1', votes: 3 }, { playerId: 'p2', votes: 1 }, { playerId: 'p3', votes: 0 }],
    });
    assert.doesNotMatch(JSON.stringify(sharedView(game, noConnections)), /"by"/);
  });

  it('同票で再投票になったときは、1回目の得票数を出し、抽選で決めたら抽選と分かるようにする', () => {
    const { game, players } = setup(4);
    const targets = ['p0', 'p1', 'p0', 'p1'];
    for (const [i, player] of players.entries()) assert.ok(game.command(player, { kind: 'VOTE', target: targets[i] }).ok);
    assert.equal(sharedView(game, noConnections).voteResult?.pmId, null);
    for (const [i, player] of players.entries()) assert.ok(game.command(player, { kind: 'VOTE', target: targets[i] }).ok);
    const result = sharedView(game, noConnections).voteResult;
    assert.equal(result?.runoff, true);
    assert.equal(result?.drawn, true);
    assert.equal(result?.pmId, 'p0');
  });

  it('剥奪が公開され、マージ権限のない実装は反映されず、次のスプリントでも権限が維持される', () => {
    const { game, players } = setup(3);
    const [pm, restricted] = players;
    allCommand(game, () => ({ kind: 'VOTE', target: pm.id }));
    allCommand(game, () => ({ kind: 'READY' }));
    assert.equal(game.command(restricted, { kind: 'MANAGE', merge: { target: pm.id, change: 'REVOKE' } }).ok, false);
    allCommand(game, (player) => player === pm
      ? { kind: 'MANAGE', merge: { target: restricted.id, change: 'REVOKE' } }
      : { kind: 'MANAGE' });
    assert.equal(sharedView(game, noConnections).mergeHistory[0].target, restricted.id);
    assert.ok(game.submit(restricted.id, implement).ok);
    for (const player of players.filter((p) => p !== restricted)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    enterRetro(game);
    assert.deepEqual(game.commits[0].result, { kind: 'NOT_MERGED' });

    allCommand(game, () => ({ kind: 'READY' }));
    enterDevelopment(game);
    assert.equal(restricted.canMerge, false);
    assert.ok(game.submit(restricted.id, implement).ok);
    for (const player of players.filter((p) => p !== restricted)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    enterRetro(game);
    assert.deepEqual(game.commits[1].result, { kind: 'NOT_MERGED' });
  });
});

/** 通知の見出しと中身をつないだ文字列 */
function noticeText(notice: { message: string; details?: string[] } | undefined): string {
  return [notice?.message, ...(notice?.details ?? [])].join(' ／ ');
}

describe('§5 特殊能力と §10 情報の公開範囲', () => {
  it('17人で全役職が配られ、無能本人には専門職、内通者本人にだけ仲間を通知する', () => {
    const { game, players } = setup(17);
    assert.equal(new Set(players.map((player) => player.role)).size, 11);
    const incompetent = byRole(players, 'INCOMPETENT');
    const insider = byRole(players, 'INSIDER');
    const spy = byRole(players, 'SPY');
    assert.equal(privateView(game, incompetent).role, incompetent.specialty);
    assert.equal(privateView(game, incompetent).specialty, null);
    assert.match(privateView(game, insider).notices[0]!.message, new RegExp(spy.name));
    assert.equal(privateView(game, spy).notices.length, 0);
    // 役職の構成（settings）は全員に公開するので除き、誰がどの役職かが出ないことを確かめる
    const json = JSON.stringify({ ...sharedView(game, noConnections), settings: undefined });
    for (const player of players) assert.ok(!json.includes(player.token) && !json.includes(player.role!));
  });

  function managedGame(protect: boolean) {
    const { game, players } = setup(11);
    const cracker = byRole(players, 'CRACKER');
    const monitor = byRole(players, 'IT');
    const security = byRole(players, 'SECURITY');
    const victim = byRole(players, 'SPY');
    allCommand(game, () => ({ kind: 'VOTE', target: players[0].id }));
    allCommand(game, () => ({ kind: 'READY' }));
    allCommand(game, (player) => ({
      kind: 'MANAGE',
      target: player === cracker || player === monitor || (player === security && protect) ? victim.id : undefined,
    }));
    return { game, players, cracker, monitor, security, victim };
  }

  it('保護がクラッキングに優先し、保護対象・監視結果・元の選択を公開しない', () => {
    const { game, players, cracker, monitor, security, victim } = managedGame(true);
    victim.hand = ['IMPLEMENT', 'TEST', 'FIX'];
    assert.ok(game.submit(victim.id, implement).ok);
    for (const player of players.filter((p) => p !== victim)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    assert.ok(game.command(cracker, { kind: 'CRACK', operation: { kind: 'INTERRUPT' } }).ok);
    assert.equal(privateView(game, victim).crack, null);
    assert.equal(privateView(game, victim).managementTarget, null);
    assert.equal(sharedView(game, noConnections).result, null);
    enterRetro(game);

    assert.equal(game.commits.length, 1);
    assert.match(privateView(game, security).notices[0].message, /防ぎました/);
    assert.match(noticeText(privateView(game, monitor).notices[0]), /選択：通常実装.*実行：通常実装.*被害：なし/);
    assert.doesNotMatch(JSON.stringify(sharedView(game, noConnections)), /被害|防ぎました|managementTarget|interrupt/i);
  });

  it('クラッカーだけが対象の手札を確認し、カードと作業領域を選び直せる', () => {
    const { game, players, cracker, monitor, victim } = managedGame(false);
    victim.hand = ['IMPLEMENT', 'AI_IMPLEMENT', 'FIX'];
    assert.ok(game.submit(victim.id, implement).ok);
    for (const player of players.filter((p) => p !== victim)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    assert.deepEqual(privateView(game, cracker).crackTarget?.hand, ['IMPLEMENT', 'AI_IMPLEMENT', 'FIX']);
    assert.equal(privateView(game, monitor).crackTarget, undefined);
    assert.equal('crackTarget' in sharedView(game, noConnections), false);
    assert.ok(game.command(cracker, { kind: 'CRACK', operation: {
      kind: 'CHANGE_CARD', slot: 1, action: { card: 'AI_IMPLEMENT', area: 'BACKEND', injectBug: false },
    } }).ok);
    enterRetro(game);

    assert.deepEqual(victim.hand, ['IMPLEMENT', 'FIX']);
    assert.equal(privateView(game, victim).submission?.card, 'IMPLEMENT');
    assert.equal(game.commits[0].card, 'AI_IMPLEMENT');
    assert.equal(game.commits[0].area, 'BACKEND');
    assert.equal(sharedView(game, noConnections).commits[0].card, 'IMPLEMENT');
    assert.match(noticeText(privateView(game, monitor).notices[0]), /選択：通常実装.*実行：AI実装.*被害：あり/);
    assert.equal(privateView(game, cracker).submission, null);
  });

  it('クラッカーのバグ混入を、操作されたスパイ本人の仕込みとして表示しない', () => {
    const { game, players, cracker, victim } = managedGame(false);
    assert.ok(game.submit(victim.id, implement).ok);
    for (const player of players.filter((p) => p !== victim)) assert.ok(game.command(player, { kind: 'PASS' }).ok);
    assert.ok(game.command(cracker, { kind: 'CRACK', operation: {
      kind: 'CHANGE_CARD', slot: 0, action: { ...implement, injectBug: true },
    } }).ok);
    enterRetro(game);
    assert.equal(game.commits[0].intentional, true);
    assert.equal(game.commits[0].crackerId, cracker.id);
    assert.deepEqual(privateView(game, victim).injectedCommitIds, []);
    assert.doesNotMatch(JSON.stringify(sharedView(game, noConnections)), /crackerId|intentional/);
  });

});
