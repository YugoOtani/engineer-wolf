// 開発領域（§3）。プロジェクトはフロントエンド・バックエンド・インフラの3つからなる。

export type Area = 'FRONTEND' | 'BACKEND' | 'INFRA';

/** 開発領域の並び。画面や一覧はこの順に出す */
export const AREAS: readonly Area[] = ['FRONTEND', 'BACKEND', 'INFRA'];

/**
 * 1つの開発領域の状態。
 * コミット履歴（§3）は、CI/CD（§9 Phase 5）を作るときに足す
 */
export interface AreaState {
  area: Area;
  /** 必要工数 */
  required: number;
  /** 消化済み工数。required を超えない */
  done: number;
  /** 残存バグ数。原則として非公開（§3、§10） */
  bugs: number;
}

/** 工数係数（§3）。0.6 を、小数の誤差が出ないように分数で持つ */
const WORK_FACTOR = { numerator: 6, denominator: 10 };

/** プロジェクト全体の必要工数（§3）。floor(参加人数 × スプリント数 × 工数係数) */
export function totalRequiredWork(playerCount: number, sprintCount: number): number {
  return Math.floor((playerCount * sprintCount * WORK_FACTOR.numerator) / WORK_FACTOR.denominator);
}

/** ホストが決める、領域ごとの必要工数 */
export type RequiredWork = Record<Area, number>;

/**
 * 開発領域を、進捗とバグが0の状態で作る（§8-2、§8-6）。
 * custom があれば、その必要工数にする。なければ全体の必要工数を3つの領域へ均等に近くなるよう分け、
 * 割り切れない分は AREAS の先の領域から1ずつ足す
 */
export function createAreas(playerCount: number, sprintCount: number, custom: RequiredWork | null = null): AreaState[] {
  if (custom !== null) return AREAS.map((area) => ({ area, required: custom[area], done: 0, bugs: 0 }));
  const total = totalRequiredWork(playerCount, sprintCount);
  const base = Math.floor(total / AREAS.length);
  const remainder = total % AREAS.length;
  return AREAS.map((area, i) => ({ area, required: base + (i < remainder ? 1 : 0), done: 0, bugs: 0 }));
}
