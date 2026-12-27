// 1つのブランチ（開発領域）に積んだコミット。ブランチの進捗の下に、CI/CD で適用された順（上が古い）に並べ、押すとそのコミットを選ぶ。
// テストはコミットとは別の区切り線にして、調べた時点の位置に挟む。
// showSprints のときは、スプリントが変わるところに「Sprint 2」の見出しを挟む（複数のスプリントをまとめて出すとき）。
// バグが入ったかどうかは、終わるまで分からないので出さない

import type { SharedView } from '../../api.ts';
import { testedBugs } from '../../commitText.ts';
import { CommitRow } from './CommitRow.tsx';
import { TestMarker } from './TestMarker.tsx';
import type { CommitPicker } from './Branches.tsx';

type Commit = SharedView['commits'][number];

interface Props {
  area: Commit['area'];
  commits: readonly Commit[];
  /** プレイヤーの ID から、出す名前（自分なら「あなた」） */
  names: ReadonlyMap<string, string>;
  showSprints: boolean;
  sprintGains?: ReadonlyMap<number, number> | undefined;
  commitPicker?: CommitPicker | undefined;
  onSelect: (id: number) => void;
}

export function BranchCommits({ area, commits, names, showSprints, sprintGains, onSelect, commitPicker }: Props) {
  if (commits.length === 0) return null;
  return (
    <ol className="branch-commits" aria-label="コミット">
      {commits.map((c, i) => (
        <BranchEntry key={c.id} commit={c} area={area} names={names} onSelect={onSelect} commitPicker={commitPicker}
          sprintHeading={showSprints && c.sprint !== commits[i - 1]?.sprint} sprintGain={sprintGains?.get(c.sprint)} />
      ))}
    </ol>
  );
}

interface EntryProps {
  commit: Commit;
  area: Commit['area'];
  names: ReadonlyMap<string, string>;
  /** このコミットの前にスプリントの見出しを出すか */
  sprintHeading: boolean;
  sprintGain: number | undefined;
  commitPicker?: CommitPicker | undefined;
  onSelect: (id: number) => void;
}

function BranchEntry({ commit, area, names, sprintHeading, sprintGain, onSelect, commitPicker }: EntryProps) {
  const bugs = testedBugs(commit, area);
  const author = names.get(commit.playerId);
  const pick = commitPicker?.ids.has(commit.id) ? () => commitPicker.onSelect(commit.id) : undefined;
  return (
    <li>
      {sprintHeading && <span className="sprint-marker">Sprint {commit.sprint}
        {sprintGain !== undefined && <> <b className="branch-gain">+{sprintGain}</b></>}
      </span>}
      {bugs !== undefined
        ? <TestMarker bugs={bugs} author={author} onSelect={() => onSelect(commit.id)} />
        : <CommitRow commit={commit} author={author} onSelect={pick ?? (() => onSelect(commit.id))} picking={pick !== undefined} />}
    </li>
  );
}
