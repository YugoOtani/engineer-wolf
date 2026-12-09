// コミット履歴（§10 実行されたカード・使用者・作業対象は全員に公開）を、git のコミットグラフのように並べる。
// 開発領域ごとに縦の線を引き、コミットした領域の線に点を打つ。並び順は渡された順のまま。
// バグが入ったかどうかは、終わるまで分からないので出さない

import type { SharedView } from '../../api.ts';
import { commitHash, commitMessage } from '../../commitText.ts';

interface Props {
  commits: SharedView['commits'];
  /** 線を引く開発領域。この順に左から並べる */
  areas: SharedView['areas'];
  players: SharedView['players'];
  myId: string;
  /** 背景を付けて目立たせるコミット */
  highlight?: (commit: SharedView['commits'][number]) => boolean;
}

export function CommitGraph({ commits, areas, players, myId, highlight }: Props) {
  const names = new Map(players.map((p) => [p.id, p.id === myId ? 'あなた' : p.name]));
  return (
    <ol className="panel-list" aria-label="コミット">
      {commits.map((c) => (
        <li key={c.id} className={highlight?.(c) ? 'commit is-highlighted' : 'commit'}>
          <span className="commit-lanes" aria-hidden="true">
            {areas.map((a) => (
              <span key={a.area} className={`commit-lane lane-${a.area}`}>
                {a.area === c.area && <span className="commit-dot" />}
              </span>
            ))}
          </span>
          <span className="commit-hash">{commitHash(c.id)}</span>
          <span className="commit-message">{commitMessage(c)}</span>
          <span className="commit-author">{names.get(c.playerId)}</span>
        </li>
      ))}
    </ol>
  );
}
