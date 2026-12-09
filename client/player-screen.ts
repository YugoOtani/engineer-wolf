// 個人エリア。そのプレイヤーにしか見えない情報と、そのプレイヤーの操作だけを表示する。
// 本番ではスマホ1台の画面に相当する。
//
// 表示するもの: 役職、手札、開発フェーズの行動の選択と提出、準備完了ボタン、本人だけが知っている事実。
// 全員に見える情報（進捗やコミットログ）はここには出さず、共有ボード（shared-board.ts）に出す。
//
// 個人データ（GET /private）は、このプレイヤーのトークンで取る。
// 共有データ（GET /shared）は main.ts が1回取って全員に配る。中身は全員同じなので、誰のトークンで取っても同じになる。

import type {
  AreaKey,
  CardKind,
  DevActionRequest,
  OkResponse,
  Phase,
  PrivateView,
  RulesResponse,
  SharedView,
} from '../src/shared/api.ts';
import { ApiError, callApi } from './api.ts';
import { describeCommit, esc, implementCommits } from './format.ts';

/** 開発フェーズで選択中の内容（提出前の下書き）。再描画しても消えないよう画面とは別に持つ */
interface Draft {
  cardId: string | null;
  area: AreaKey;
  targetCommitId: number | null;
  sabotage: boolean;
}

export class PlayerScreen {
  readonly playerId: string;
  private readonly gameId: string;
  private readonly token: string;
  private readonly rules: RulesResponse;
  private readonly root: HTMLElement;

  private shared: SharedView | null = null;
  private mine: PrivateView | null = null;
  private draft: Draft = emptyDraft();
  private errorMessage = '';

  constructor(options: { gameId: string; playerId: string; token: string; rules: RulesResponse; root: HTMLElement }) {
    this.gameId = options.gameId;
    this.playerId = options.playerId;
    this.token = options.token;
    this.rules = options.rules;
    this.root = options.root;

    // ボタンや入力欄のイベントは root でまとめて受ける（描き直しても付け直さなくてよい）
    this.root.addEventListener('click', (event) => this.handleClick(event));
    this.root.addEventListener('change', (event) => this.handleChange(event));
  }

  /** 最後に受け取った共有データのフェーズ（まだなければ null） */
  get phase(): Phase | null {
    return this.shared?.phase ?? null;
  }

  /** パネルを画面から取り除く */
  destroy(): void {
    this.root.remove();
  }

  // ───────────── サーバーとのやりとり ─────────────

  /**
   * 最新の共有データを受け取り、自分の個人データを取り直して描き直す。
   * SSE の通知を受けたときに main.ts から呼ばれる。
   */
  async refresh(shared: SharedView): Promise<void> {
    const mine = await callApi<PrivateView>('GET', `/api/games/${this.gameId}/private`, this.token);

    // 通知が続けて来ると、古いレスポンスが後から届くことがある。古いものは捨てる
    if (this.mine && mine.version < this.mine.version) return;

    // スプリントかフェーズが変わったら下書きを捨てる（自分の提出があればそれを下書きにする）
    if (this.shared?.sprint !== shared.sprint || this.shared?.phase !== shared.phase) {
      this.draft = draftFrom(mine.submission);
      this.errorMessage = '';
    }
    this.shared = shared;
    this.mine = mine;
    this.render();
  }

  private async send(path: string, body?: unknown): Promise<void> {
    try {
      await callApi<OkResponse>('POST', `/api/games/${this.gameId}/${path}`, this.token, body ?? {});
      this.errorMessage = '';
    } catch (error) {
      this.errorMessage = error instanceof ApiError ? error.message : String(error);
      this.render();
    }
    // 成功したときは SSE の通知で refresh() が呼ばれるので、ここでは描き直さない
  }

  markReady(): Promise<void> {
    return this.send('ready');
  }

  submitDraft(): Promise<void> {
    const kind = this.selectedCardKind();
    const body: DevActionRequest = {
      cardId: this.draft.cardId,
      area: kind === 'review' || kind === null ? null : this.draft.area,
      targetCommitId: kind === 'review' ? this.draft.targetCommitId : null,
      sabotage: kind === 'implement' && this.draft.sabotage,
    };
    return this.send('dev-action', body);
  }

  /** 動作確認用: まだ提出していなければ、手札からランダムに1枚出す */
  async autoSubmit(): Promise<void> {
    const { shared, mine } = this;
    if (!shared || !mine || shared.phase !== 'DEVELOPMENT' || this.me()?.submitted) return;

    const card = pickRandom(mine.hand);
    const reviewable = implementCommits(shared, this.rules);
    const isReview = card !== undefined && this.rules.cards[card.type].kind === 'review';

    this.draft = {
      cardId: !card || (isReview && reviewable.length === 0) ? null : card.id, // レビュー対象がなければパス
      area: pickRandom(this.rules.areas) ?? 'frontend',
      targetCommitId: pickRandom(reviewable)?.id ?? null,
      sabotage: false,
    };
    await this.submitDraft();
  }

  // ───────────── 入力の受け取り ─────────────

  private handleClick(event: Event): void {
    const action = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'ready') void this.markReady();
    if (action === 'submit') void this.submitDraft();
  }

  private handleChange(event: Event): void {
    const input = event.target as HTMLInputElement | HTMLSelectElement;
    switch (input.name) {
      case 'card':
        this.draft.cardId = input.value === '' ? null : input.value;
        break;
      case 'area':
        this.draft.area = input.value as AreaKey;
        break;
      case 'targetCommit':
        this.draft.targetCommitId = input.value === '' ? null : Number(input.value);
        break;
      case 'sabotage':
        this.draft.sabotage = (input as HTMLInputElement).checked;
        break;
      default:
        return;
    }
    this.render(); // 選んだカードによって出す入力欄が変わるため
  }

  // ───────────── 描画 ─────────────

  private render(): void {
    const me = this.me();
    if (!this.shared || !this.mine || !me) return;

    this.root.className = 'player-screen';
    this.root.innerHTML = `
      <header>
        <h2>${esc(me.name)}${this.shared.hostId === me.id ? ' <small>ホスト</small>' : ''}</h2>
        <p class="role">${this.roleText()}</p>
      </header>
      ${this.renderControls()}
      ${this.errorMessage ? `<p class="error">${esc(this.errorMessage)}</p>` : ''}
      ${this.renderHand()}
      ${this.renderSecrets()}
    `;
  }

  private roleText(): string {
    const role = this.mine?.role;
    if (!role) return '役職: 未定';
    const def = this.rules.roles[role];
    return `役職: <strong>${def.label}</strong>（${this.rules.teams[def.team]}）`;
  }

  /** フェーズごとの操作欄 */
  private renderControls(): string {
    const me = this.me()!;
    switch (this.shared!.phase) {
      case 'PLANNING':
        return readyButton(me.ready, '議論が終わった（準備完了）');
      case 'RETRO':
        return readyButton(me.ready, '結果を確認した（次へ）');
      case 'DEVELOPMENT':
        return this.renderDevForm(me.submitted);
      default:
        return '';
    }
  }

  private renderDevForm(submitted: boolean): string {
    const shared = this.shared!;
    const mine = this.mine!;
    const kind = this.selectedCardKind();
    const role = mine.role ? this.rules.roles[mine.role] : null;

    const cardOptions = [
      ...mine.hand.map((card) => radio('card', card.id, this.rules.cards[card.type].label, this.draft.cardId === card.id)),
      radio('card', '', 'パス', this.draft.cardId === null),
    ].join('');

    // 実装・バグ修正・テスト → 開発領域を選ぶ（★は自分の専門領域）
    const areaSelect =
      kind === 'implement' || kind === 'fix' || kind === 'test'
        ? `<label>対象領域 <select name="area">${this.rules.areas
            .map((key) => {
              const star = role?.specialties.includes(key) ? '★' : '';
              return option(key, `${star}${this.rules.areaLabels[key]}`, this.draft.area === key);
            })
            .join('')}</select></label>`
        : '';

    // コードレビュー → 過去の実装コミットを選ぶ
    const commitSelect =
      kind === 'review'
        ? `<label>対象コミット <select name="targetCommit">
            ${option('', '選んでください', this.draft.targetCommitId === null)}
            ${implementCommits(shared, this.rules)
              .map((c) => option(String(c.id), describeCommit(c, shared, this.rules), this.draft.targetCommitId === c.id))
              .join('')}
          </select></label>`
        : '';

    // 産業スパイの実装 → 意図的なバグ混入を選べる
    const sabotage =
      kind === 'implement' && role?.canSabotage
        ? `<label class="sabotage"><input type="checkbox" name="sabotage" ${this.draft.sabotage ? 'checked' : ''}> 意図的にバグを混入する</label>`
        : '';

    // <form> で囲むのは、ラジオボタンのグループをパネルごとに分けるため（同じ name が画面に複数ある）
    return `<form class="controls">
      <div class="cards">${cardOptions}</div>
      ${areaSelect}${commitSelect}${sabotage}
      <button type="button" data-action="submit">${submitted ? '出し直す' : '提出する'}</button>
      ${submitted ? '<span class="note">提出済み（全員がそろうまで変更できます）</span>' : ''}
    </form>`;
  }

  private renderHand(): string {
    const cards = this.mine!.hand.map((card) => `<li>${this.rules.cards[card.type].label}</li>`).join('');
    return `<div class="hand"><span>手札</span><ul>${cards}</ul></div>`;
  }

  /** 本人だけが知っている事実（いまは意図的なバグ混入だけ） */
  private renderSecrets(): string {
    const ids = this.mine!.sabotagedCommitIds;
    if (ids.length === 0) return '';
    const list = ids.map((id) => `#${id}`).join('、');
    return `<p class="secret">あなただけが知っていること: ${list} で意図的にバグを混入した</p>`;
  }

  // ───────────── 小さな部品 ─────────────

  /** 共有データの中の自分（提出・準備完了の状態を見るため） */
  private me() {
    return this.shared?.players.find((p) => p.id === this.playerId) ?? null;
  }

  private selectedCardKind(): CardKind | null {
    const card = this.mine?.hand.find((c) => c.id === this.draft.cardId);
    return card ? this.rules.cards[card.type].kind : null;
  }
}

// ───────────── モジュール内の関数 ─────────────

function emptyDraft(): Draft {
  return { cardId: null, area: 'frontend', targetCommitId: null, sabotage: false };
}

function draftFrom(submission: DevActionRequest | null): Draft {
  if (!submission) return emptyDraft();
  return {
    cardId: submission.cardId,
    area: submission.area ?? 'frontend',
    targetCommitId: submission.targetCommitId ?? null,
    sabotage: submission.sabotage ?? false,
  };
}

function readyButton(ready: boolean, label: string): string {
  return `<section class="controls">
    <button type="button" data-action="ready" ${ready ? 'disabled' : ''}>${ready ? '待機中…' : label}</button>
  </section>`;
}

function radio(name: string, value: string, label: string, checked: boolean): string {
  return `<label><input type="radio" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}> ${esc(label)}</label>`;
}

function option(value: string, label: string, selected: boolean): string {
  return `<option value="${esc(value)}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;
}

function pickRandom<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}
