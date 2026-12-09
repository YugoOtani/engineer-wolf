// バグの発生履歴（§12 終わったあとに公開）。どのコミットでバグが入り、それが意図的だったか（偶発・意図的）

import type { SharedView } from '../../api.ts';
import { commitHash } from '../../commitText.ts';
import { Panel } from '../../components/Panel.tsx';
import { AREA_CODES } from '../../labels.ts';

interface Props {
  commits: SharedView['commits'];
  players: SharedView['players'];
  result: NonNullable<SharedView['result']>;
  myId: string;
}

export function BugHistory({ commits, players, result, myId }: Props) {
  if (result.bugs.length === 0) return null;
  const names = new Map(players.map((p) => [p.id, p.id === myId ? 'あなた' : p.name]));
  const byId = new Map(commits.map((c) => [c.id, c]));
  return (
    <Panel title="バグの履歴">
      <ol className="panel-list">
        {result.bugs.map((bug) => {
          const commit = byId.get(bug.commitId);
          if (commit === undefined) return null;
          return (
            <li key={bug.commitId} className="bug-row">
              <span className="commit-hash">{commitHash(commit.id)}</span>
              <span className="bug-what">
                {AREA_CODES[commit.area]} S{commit.sprint} · {names.get(commit.playerId)}
              </span>
              <span className={bug.intentional ? 'bug-kind is-intentional' : 'bug-kind'}>
                {bug.intentional ? '意図的' : '偶発'}
              </span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
