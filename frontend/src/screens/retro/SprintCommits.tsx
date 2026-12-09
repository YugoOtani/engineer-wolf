// このスプリントのコミット（§10 実行されたカード・使用者・作業対象は全員に公開）。CI/CD で処理した順に並べる。
// バグが入ったかどうかは、終わるまで分からない

import type { SharedView } from '../../api.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

interface Props {
  commits: SharedView['commits'];
  players: SharedView['players'];
  sprint: number;
}

export function SprintCommits({ commits, players, sprint }: Props) {
  const names = new Map(players.map((p) => [p.id, p.name]));
  return (
    <>
      <p>このスプリントのコミット</p>
      <ol>
        {commits
          .filter((c) => c.sprint === sprint)
          .map((c) => (
            <li key={c.id}>
              {names.get(c.playerId)} が{AREA_LABELS[c.area]}に{CARD_LABELS[c.card]}（+{c.progress}）
            </li>
          ))}
      </ol>
    </>
  );
}
