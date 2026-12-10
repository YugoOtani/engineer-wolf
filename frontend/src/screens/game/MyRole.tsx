// 自分の役職と陣営（§4）。本人にだけ見える

import type { PrivateView } from '../../api.ts';
import { ROLE_LABELS, ROLE_TEAMS, TEAM_LABELS } from '../../labels.ts';

const ABILITIES: Partial<Record<NonNullable<PrivateView['role']>, string>> = {
  FRONTEND_ENGINEER: 'フロントエンドの実装で進捗がさらに1増えます。',
  BACKEND_ENGINEER: 'バックエンドの実装で進捗がさらに1増えます。',
  INFRA_ENGINEER: 'インフラの実装で進捗がさらに1増えます。',
  FULLSTACK: 'すべての領域の実装で進捗がさらに1増えます。',
  IT: '管理で1人を選び、その人の選択と実行結果を確認できます。',
  QA: 'テストカードで全領域の残存バグ数を公開します。',
  SECURITY: '管理で1人を選び、今スプリントのクラッキングから守れます。',
  SPY: '実装カードを出すときに、意図的なバグ混入を選べます。',
  CRACKER: '管理で対象を指定し、カード提出後に操作を選べます。',
  INSIDER: '通知で仲間を確認できます。専門領域の実装では進捗がさらに1増えます。',
};

export function MyRole({ role, specialty }: Pick<PrivateView, 'role' | 'specialty'>) {
  if (role === null) return null;
  const team = ROLE_TEAMS[role];
  return (
    <article className="card">
      <h2 className="card-head">役職</h2>
      <div className="card-body role-card-body">
        <span className={`role-team team-${team}`}>{TEAM_LABELS[team]}</span>
        <p className="role-name">{ROLE_LABELS[role]}</p>
        {specialty && <p>開発能力：{ROLE_LABELS[specialty]}</p>}
        {ABILITIES[role] && <p>{ABILITIES[role]}</p>}
      </div>
    </article>
  );
}
