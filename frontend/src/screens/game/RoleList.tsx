// このゲームの役職の構成（人数）と、それぞれの陣営と能力。全員に公開している情報だけを出す

import type { SharedView } from '../../api.ts';
import { ROLE_ABILITIES, ROLE_SLOT_LABELS, ROLE_SLOT_TEAMS, TEAM_LABELS } from '../../labels.ts';

export function RoleList({ settings }: { settings: SharedView['settings'] }) {
  return (
    <article className="card">
      <h2 className="card-head">役職一覧</h2>
      <ul className="card-body role-list">
        {settings.roles.map(({ role, count }) => {
          const team = ROLE_SLOT_TEAMS[role];
          return (
            <li key={role} className="role-list-item">
              <span className="role-list-head">
                <span className="role-list-name">{ROLE_SLOT_LABELS[role]}</span>
                <span className="role-list-count">{count}人</span>
              </span>
              <span className={`role-team team-${team}`}>{TEAM_LABELS[team]}</span>
              <span className="role-list-ability">{ROLE_ABILITIES[role]}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
