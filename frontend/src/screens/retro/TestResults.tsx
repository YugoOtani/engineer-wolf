// そのスプリントのテスト結果（§7.4 全員に公開）。コミット履歴とは別に、領域ごとの残存バグ数を表で出す。
// QA のテストは全領域、ほかの人のテストは出した領域だけの数が出る。テストがなければ出さない

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { AREA_LABELS } from '../../labels.ts';

type Commit = SharedView['commits'][number];

interface Props {
  commits: SharedView['commits'];
  areas: SharedView['areas'];
  players: SharedView['players'];
  myId: string;
}

export function TestResults({ commits, areas, players, myId }: Props) {
  const tests = commits.filter((c) => c.result?.kind === 'TEST');
  if (tests.length === 0) return null;
  const names = new Map(players.map((p) => [p.id, p.id === myId ? 'あなた' : p.name]));
  return (
    <Panel title="テスト結果">
      <table className="test-table">
        <thead>
          <tr>
            <th scope="col">テストした人</th>
            {areas.map((a) => <th key={a.area} scope="col">{AREA_LABELS[a.area]}</th>)}
          </tr>
        </thead>
        <tbody>
          {tests.map((test) => (
            <tr key={test.id}>
              <th scope="row">{names.get(test.playerId)}</th>
              {areas.map((a) => <td key={a.area}><BugCount count={bugsIn(test, a.area)} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function BugCount({ count }: { count: number | undefined }) {
  if (count === undefined) return <span className="test-none">－</span>;
  return <span className={count > 0 ? 'test-bugs' : 'test-clean'}>{count}件</span>;
}

/** そのテストで分かった、領域の残存バグ数。調べていない領域は undefined */
function bugsIn(test: Commit, area: Commit['area']): number | undefined {
  if (test.result?.kind !== 'TEST') return undefined;
  return test.result.counts.find((c) => c.area === area)?.bugs;
}
