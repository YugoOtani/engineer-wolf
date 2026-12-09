// コミット履歴（§3、§10）。誰がどのカードをどの領域に使い、どれだけ進んだか。新しいスプリントを上に出す。
// バグが入ったかどうかは、終わるまで分からない

import type { SharedView } from '../../api.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

interface Props {
  commits: SharedView['commits'];
  players: SharedView['players'];
}

export function CommitLog({ commits, players }: Props) {
  if (commits.length === 0) return null;
  const names = new Map(players.map((p) => [p.id, p.name]));
  return (
    <>
      <p>コミット履歴</p>
      <ol reversed>
        {[...commits].reverse().map((c) => (
          <li key={c.id}>
            スプリント{c.sprint}: {names.get(c.playerId)} が{AREA_LABELS[c.area]}に{CARD_LABELS[c.card]}（+{c.progress}）
          </li>
        ))}
      </ol>
    </>
  );
}
