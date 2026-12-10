// 自分の役職と陣営（§4）。本人にだけ見える

import type { PrivateView } from '../../api.ts';
import { ROLE_ABILITIES, ROLE_LABELS, ROLE_TEAMS, TEAM_LABELS } from '../../labels.ts';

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
        {role !== 'ENGINEER' && <p>{ROLE_ABILITIES[role]}</p>}
      </div>
    </article>
  );
}
