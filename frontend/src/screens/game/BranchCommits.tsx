// 1つのブランチ（開発領域）に積んだコミット。ブランチの進捗の下に並べ、押すとそのコミットを選ぶ。
// バグが入ったかどうかは、終わるまで分からないので出さない

import type { SharedView } from '../../api.ts';
import { commitHash, commitSubject } from '../../commitText.ts';

interface Props {
  commits: SharedView['commits'];
  /** プレイヤーの ID から、出す名前（自分なら「あなた」） */
  names: ReadonlyMap<string, string>;
  onSelect: (id: number) => void;
}

export function BranchCommits({ commits, names, onSelect }: Props) {
  if (commits.length === 0) return null;
  return (
    <ol className="branch-commits" aria-label="コミット">
      {commits.map((c) => (
        <li key={c.id}>
          <button type="button" className="commit" onClick={() => onSelect(c.id)}>
            <span className="commit-dot" aria-hidden="true" />
            <span className="commit-hash">{commitHash(c.id)}</span>
            <span className="commit-message">{commitSubject(c)}</span>
            <span className="commit-author">{names.get(c.playerId)}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
