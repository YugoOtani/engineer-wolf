// 全員の役職と所属陣営（§12 終わったあとに公開）。産業スパイ陣営に枠を付ける

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { ROLE_LABELS, TEAM_LABELS } from '../../labels.ts';

interface Props {
  players: SharedView['players'];
  result: NonNullable<SharedView['result']>;
  myId: string;
}

export function RoleReveal({ players, result, myId }: Props) {
  const roles = new Map(result.players.map((p) => [p.id, p]));
  return (
    <Panel title="役職">
      <ul className="role-grid">
        {players.map((p) => {
          const revealed = roles.get(p.id);
          return (
            <li key={p.id} className={revealed === undefined ? undefined : `team-${revealed.team}`}>
              <span className="role-grid-name">{p.id === myId ? `${p.name}（あなた）` : p.name}</span>
              {revealed !== undefined && (
                <span className="role-grid-role" title={TEAM_LABELS[revealed.team]}>
                  {ROLE_LABELS[revealed.role]}{revealed.specialty && `（${ROLE_LABELS[revealed.specialty]}）`}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
