// 自分が意図的にバグを混入したコミット（§5.7）。本人にだけ見える。1つもなければ出さない

import type { PrivateView, SharedView } from '../../api.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

interface Props {
  ids: PrivateView['injectedCommitIds'];
  commits: SharedView['commits'];
}

export function MyInjections({ ids, commits }: Props) {
  if (ids.length === 0) return null;
  const injected = commits.filter((c) => ids.includes(c.id));
  return (
    <>
      <p>あなたが意図的にバグを入れたコミット</p>
      <ul>
        {injected.map((c) => (
          <li key={c.id}>
            #{c.id} スプリント{c.sprint}: {AREA_LABELS[c.area]}に{CARD_LABELS[c.card]}
          </li>
        ))}
      </ul>
    </>
  );
}
