// サーバーとブラウザで共有する「API の形」。型だけを置く（実行されるコードは置かない）。
// API を変えるときは、まずこのファイルを直す。サーバーとブラウザの両方で型エラーが出るので直し漏れに気づける。

// ───────────── 基本の型 ─────────────

/** 開発領域（RULE.md §3） */
export type AreaKey = 'frontend' | 'backend' | 'infra';

/** 陣営（RULE.md §2） */
export type Team = 'company' | 'spy';

/** 役職（RULE.md §4 のうち雛形で扱うもの） */
export type RoleKey = 'FRONTEND_ENGINEER' | 'BACKEND_ENGINEER' | 'INFRA_ENGINEER' | 'FULLSTACK_ENGINEER' | 'SPY';

/** アクションカード（RULE.md §7） */
export type CardType = 'NORMAL_IMPL' | 'AI_IMPL' | 'TEST' | 'BUG_FIX' | 'CODE_REVIEW';

/** CI/CD での処理の種類 */
export type CardKind = 'implement' | 'fix' | 'test' | 'review';

/**
 * フェーズ。RULE.md §9 の7フェーズを雛形では絞っている。
 *   PLANNING    … Phase 2 スプリントプランニング（全員が「準備完了」で次へ）
 *   DEVELOPMENT … Phase 4 開発（全員が提出したら Phase 5 CI/CD を自動で実行）
 *   RETRO       … Phase 6 レトロスペクティブ（全員が「準備完了」で Phase 7 スプリント終了）
 * Phase 1 PM選出 と Phase 3 管理 は未実装。
 */
export type Phase = 'LOBBY' | 'PLANNING' | 'DEVELOPMENT' | 'RETRO' | 'FINISHED';

export interface Card {
  id: string;
  type: CardType;
}

export interface RoleDefinition {
  label: string;
  team: Team;
  /** 進捗補正を受ける開発領域 */
  specialties: AreaKey[];
  /** 実装時に意図的なバグ混入を選べるか（RULE.md §5.7） */
  canSabotage: boolean;
}

export interface CardDefinition {
  label: string;
  kind: CardKind;
  /** 出現率（%） */
  weight: number;
  /** 実装カードだけが持つ */
  progress?: number;
  bugRate?: number;
}

// ───────────── リクエスト ─────────────

/** POST /api/games, POST /api/games/:id/join */
export interface JoinRequest {
  name: string;
}

/** POST /api/games/:id/start（ホストだけ） */
export interface StartRequest {
  sprintCount: number;
}

/** POST /api/games/:id/dev-action。cardId が null ならパス */
export interface DevActionRequest {
  cardId: string | null;
  /** 実装・テスト・バグ修正の対象領域 */
  area?: AreaKey | null;
  /** コードレビューの対象コミット */
  targetCommitId?: number | null;
  /** 意図的なバグ混入（産業スパイの実装のみ） */
  sabotage?: boolean;
}

// ───────────── レスポンス ─────────────

/** POST /api/games, POST /api/games/:id/join */
export interface JoinResponse {
  gameId: string;
  playerId: string;
  /** 以降のリクエストで Authorization: Bearer <token> として送る */
  token: string;
}

export interface OkResponse {
  ok: true;
}

export interface ErrorResponse {
  error: string;
}

/** GET /api/rules。画面に出すラベル類 */
export interface RulesResponse {
  areas: AreaKey[];
  areaLabels: Record<AreaKey, string>;
  roles: Record<RoleKey, RoleDefinition>;
  cards: Record<CardType, CardDefinition>;
  teams: Record<Team, string>;
}

/** 全員に公開する、行動の結果（どれが入るかはカードの種類による） */
export interface PublicResult {
  /** 実装: 実際に増えた進捗 */
  progress?: number;
  /** バグ修正: 1件直せたか */
  fixed?: boolean;
  /** テスト: その時点の残存バグ数 */
  bugCount?: number;
  /** コードレビュー: 対象コミットがバグを生んだか */
  foundBug?: boolean;
}

/** 非公開の事実。ゲーム終了後に全員へ公開する */
export interface CommitSecret {
  causedBug: boolean;
  intentional: boolean;
}

export interface CommitView {
  id: number;
  sprint: number;
  playerId: string;
  /** null ならパス */
  cardType: CardType | null;
  area: AreaKey | null;
  targetCommitId: number | null;
  publicResult: PublicResult;
  /** ゲーム終了後だけ入る */
  secret?: CommitSecret;
}

export interface PlayerView {
  id: string;
  name: string;
  /** 開発フェーズで提出済みか（中身は見えない） */
  submitted: boolean;
  /** PLANNING / RETRO で「準備完了」を押したか */
  ready: boolean;
  /** ゲーム終了後だけ入る。ゲーム中の自分の役職は PrivateView にある */
  role: RoleKey | null;
}

export interface AreaView {
  key: AreaKey;
  required: number;
  done: number;
  /** 最後のテスト結果（テストした時点の値） */
  lastTest: { sprint: number; bugCount: number } | null;
  /** 残存バグ数。ゲーム終了後だけ入る */
  bugs: number | null;
}

export interface GameResult {
  winner: Team;
  allDone: boolean;
  remainingBugs: number;
}

// ゲームの状態は「共有データ」と「個人データ」に分けて返す（RULE.md §10 情報の公開範囲）。
// 画面も同じ分け方で、共有データは共有の場所に、個人データは本人のエリアにだけ表示する。

/** GET /api/games/:id/shared。参加者全員に同じ内容を返す */
export interface SharedView {
  gameId: string;
  version: number;
  phase: Phase;
  sprint: number;
  sprintCount: number;
  hostId: string | null;
  players: PlayerView[];
  areas: AreaView[];
  commits: CommitView[];
  result: GameResult | null;
}

/** GET /api/games/:id/private。本人にだけ返す */
export interface PrivateView {
  version: number;
  playerId: string;
  role: RoleKey | null;
  hand: Card[];
  /** 今のスプリントで自分が提出した内容（出し直し用） */
  submission: DevActionRequest | null;
  /** 自分が意図的にバグを混入したコミットのID（RULE.md §10: 意図的なバグ混入は本人だけが知る） */
  sabotagedCommitIds: number[];
}

/** SSE GET /api/games/:id/events?token=... で送る `changed` イベントの中身 */
export interface ChangedEvent {
  version: number;
}
