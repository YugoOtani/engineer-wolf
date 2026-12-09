// コミット履歴と、バグの発生履歴（§12 終わったあとに公開）。どのコミットでバグが入り、それが意図的だったか

import type { SharedView } from '../../api.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

interface Props {
  commits: SharedView['commits'];
  players: SharedView['players'];
  result: NonNullable<SharedView['result']>;
}

export function BugHistory({ commits, players, result }: Props) {
  const names = new Map(players.map((p) => [p.id, p.name]));
  const bugs = new Map(result.bugs.map((b) => [b.commitId, b]));
  return (
    <>
      <p>コミット履歴</p>
      <ol>
        {commits.map((c) => (
          <li key={c.id}>
            スプリント{c.sprint}: {names.get(c.playerId)} が{AREA_LABELS[c.area]}に{CARD_LABELS[c.card]}（+{c.progress}）
            {bugLabel(bugs.get(c.id))}
          </li>
        ))}
      </ol>
    </>
  );
}

function bugLabel(bug: NonNullable<SharedView['result']>['bugs'][number] | undefined): string {
  if (bug === undefined) return '';
  return bug.intentional ? '（意図的なバグ混入）' : '（バグ発生）';
}
