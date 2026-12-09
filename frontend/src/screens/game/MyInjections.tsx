// 自分が意図的にバグを混入したコミット（§5.7）。本人にだけ見える。1つもなければ出さない

import type { PrivateView, SharedView } from '../../api.ts';
import { commitHash } from '../../commitText.ts';
import { AREA_CODES } from '../../labels.ts';

interface Props {
  ids: PrivateView['injectedCommitIds'];
  commits: SharedView['commits'];
}

export function MyInjections({ ids, commits }: Props) {
  if (ids.length === 0) return null;
  const injected = commits.filter((c) => ids.includes(c.id));
  return (
    <article className="card">
      <h2 className="card-head">仕込み</h2>
      <ul className="card-body secret-list">
        {injected.map((c) => (
          <li key={c.id}>
            <span className="commit-hash">{commitHash(c.id)}</span>
            <span>{AREA_CODES[c.area]}</span>
            <span>S{c.sprint}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
