// PMの投票の結果（§6）を画面いっぱいに出す。役職の確認と同じように、新しい結果が出たら開き、右上の × で閉じる。
// 閉じた結果は、リロードしても開き直さない。
// 票が入った候補者を得票数の多い順に並べ、選ばれたPMに印を付ける。誰が誰に入れたかは出さない。
// 同票で再投票になったとき（pmId が null）は、1回目の結果として出す

import type { CSSProperties } from 'react';

import type { SharedView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';

type Result = NonNullable<SharedView['voteResult']>;

export function VoteResultSheet({ shared, session }: { shared: SharedView; session: Session }) {
  const [seen, setSeen] = useStoredValue<string | null>(`engineer-wolf:vote-result-seen:${shared.gameId}:${session.playerId}`, null);
  const result = shared.voteResult;
  // 1スプリントに出る結果は、1回目と再投票の2つまで。どちらかで見分ける
  const mark = `${shared.sprint}-${result?.runoff ? 'runoff' : 'first'}`;
  if (result === null || mark === seen) return null;

  const names = new Map(shared.players.map((p) => [p.id, p.name]));
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label="PM投票の結果">
      <div className="private-sheet-inner">
        <SheetHeader title={result.runoff ? 'PM再投票の結果' : 'PM投票の結果'} onClose={() => setSeen(mark)} focusClose />
        <article className="card">
          <h2 className="card-head">得票数</h2>
          <div className="card-body">
            <VoteCounts result={result} names={names} />
          </div>
        </article>
      </div>
    </div>
  );
}

function VoteCounts({ result, names }: { result: Result; names: ReadonlyMap<string, string> }) {
  const counts = result.counts.filter((c) => c.votes > 0).sort((a, b) => b.votes - a.votes);
  const total = counts.reduce((sum, c) => sum + c.votes, 0);
  return (
    <ol className="vote-result">
      {counts.map((c) => (
        <li key={c.playerId} className={c.playerId === result.pmId ? 'is-pm' : undefined}>
          <span className="vote-name">
            {names.get(c.playerId)}
            {c.playerId === result.pmId && <span className="vote-pm">PM</span>}
          </span>
          <span className="vote-bar" style={{ '--share': c.votes / total } as CSSProperties} aria-hidden="true" />
          <span className="vote-count">{c.votes}票</span>
        </li>
      ))}
    </ol>
  );
}
