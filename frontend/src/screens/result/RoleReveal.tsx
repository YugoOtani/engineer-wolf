// 全員の役職と所属陣営（§12 終わったあとに公開）

import type { SharedView } from '../../api.ts';
import { ROLE_LABELS, TEAM_LABELS } from '../../labels.ts';

interface Props {
  players: SharedView['players'];
  result: NonNullable<SharedView['result']>;
  myId: string;
}

export function RoleReveal({ players, result, myId }: Props) {
  const roles = new Map(result.players.map((p) => [p.id, p]));
  return (
    <>
      <p>役職</p>
      <ul>
        {players.map((p) => {
          const revealed = roles.get(p.id);
          return (
            <li key={p.id}>
              {p.name}
              {p.id === myId && '（あなた）'}
              {revealed !== undefined && `: ${ROLE_LABELS[revealed.role]}（${TEAM_LABELS[revealed.team]}）`}
            </li>
          );
        })}
      </ul>
    </>
  );
}
