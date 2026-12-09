// 共有ボード。全員に同じ内容が見える情報だけを表示する（GET /shared の中身）。
// 本番では会議室の大画面、または各スマホの共通タブに相当する。
//
// 表示するもの: スプリントとフェーズ、開発進捗とテスト結果、誰が提出・準備完了したか、コミットログ。
// ゲーム終了後は、全員の役職・残存バグ数・バグの発生履歴も表示する（RULE.md §12）。

import type { RulesResponse, SharedView } from '../src/shared/api.ts';
import { PHASE_LABELS, describeCommit, esc } from './format.ts';

export class SharedBoard {
  private readonly root: HTMLElement;
  private readonly rules: RulesResponse;

  constructor(options: { root: HTMLElement; rules: RulesResponse }) {
    this.root = options.root;
    this.rules = options.rules;
  }

  clear(): void {
    this.root.innerHTML = '';
    this.root.className = '';
  }

  render(shared: SharedView): void {
    this.root.className = `shared-board ${shared.result ? `winner-${shared.result.winner}` : ''}`;
    this.root.innerHTML = `
      <div class="board-main">
        <p class="status">スプリント ${shared.sprint} / ${shared.sprintCount}・<strong>${PHASE_LABELS[shared.phase]}</strong></p>
        ${this.renderResult(shared)}
        ${this.renderAreas(shared)}
        ${this.renderPlayers(shared)}
      </div>
      ${this.renderLog(shared)}
    `;
  }

  private renderResult(shared: SharedView): string {
    const result = shared.result;
    if (!result) return '';
    const reason = !result.allDone
      ? '必要工数が未消化'
      : result.remainingBugs > 0
        ? `バグが${result.remainingBugs}件残存`
        : 'すべて完了・バグ0件';
    return `<p class="result">${esc(this.rules.teams[result.winner])}の勝利（${reason}）</p>`;
  }

  private renderAreas(shared: SharedView): string {
    const finished = shared.result !== null;
    const rows = shared.areas
      .map((area) => {
        const test = area.lastTest ? `${area.lastTest.bugCount}件（S${area.lastTest.sprint}）` : '−';
        return `<tr>
          <th>${this.rules.areaLabels[area.key]}</th>
          <td><progress max="${area.required}" value="${area.done}"></progress> ${area.done}/${area.required}</td>
          <td>${test}</td>
          ${finished ? `<td>${area.bugs}件</td>` : ''}
        </tr>`;
      })
      .join('');
    return `<table class="areas">
      <thead><tr><th>領域</th><th>進捗</th><th>最新テスト</th>${finished ? '<th>残存バグ</th>' : ''}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
  }

  /** 参加者と、今のフェーズで提出・準備完了したか */
  private renderPlayers(shared: SharedView): string {
    const waitingFor = shared.phase === 'DEVELOPMENT' ? '提出' : '準備完了';
    const items = shared.players
      .map((p) => {
        const done = shared.phase === 'DEVELOPMENT' ? p.submitted : p.ready;
        const role = p.role ? `：${this.rules.roles[p.role].label}` : ''; // ゲーム終了後だけ入っている
        return `<li class="${done ? 'done' : ''}">${esc(p.name)}${esc(role)}</li>`;
      })
      .join('');
    const caption = shared.result ? '参加者と役職' : `参加者（✓ は${waitingFor}済み）`;
    return `<div class="players"><span>${caption}</span><ul>${items}</ul></div>`;
  }

  private renderLog(shared: SharedView): string {
    const items = [...shared.commits]
      .reverse()
      .map((c) => {
        let text = describeCommit(c, shared, this.rules);
        if (c.secret?.intentional) text += ' 【意図的に混入】';
        else if (c.secret?.causedBug) text += ' 【バグ発生】';
        return `<li class="${c.sprint === shared.sprint ? 'current' : ''}">${esc(text)}</li>`;
      })
      .join('');
    return `<section class="log">
      <h3>コミットログ</h3>
      ${items ? `<ol>${items}</ol>` : '<p class="note">まだありません</p>'}
    </section>`;
  }
}
