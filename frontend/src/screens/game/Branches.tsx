// 開発領域ごとの進捗（§3、§10 全員に公開）を、ブランチのように並べる。1工数を1マスで出す。
// - before: それより後ろの done までのマスを、そのスプリントで実装された分として緑にし、数字の横に「+2」のように出す（振り返り）
// - preview: 出したあとの進捗の見込み。増える分を枠だけのマスで重ねる（カードを選んでいるとき）
// history を渡すと、各ブランチの下にその領域のコミットとテスト結果を並べる。コミットを押すと、その詳細を画面いっぱいに出す。
// レビューの詳細からは、レビューしたコミットの詳細へ進める（‹ で戻る）

import { useState, type CSSProperties, type ReactNode } from 'react';

import type { SharedView } from '../../api.ts';
import { BranchIcon } from '../../components/BranchIcon.tsx';
import { Panel } from '../../components/Panel.tsx';
import { isOnBranch } from '../../commitText.ts';
import { AREA_CODES } from '../../labels.ts';
import { BranchCommits } from './BranchCommits.tsx';
import { CommitDetailSheet } from './CommitDetailSheet.tsx';

type Area = SharedView['areas'][number]['area'];

export interface BranchRow {
  area: Area;
  required: number;
  done: number;
  before?: number;
  preview?: number;
  selected?: boolean;
  /** 右上に出す状態（「1 bug」など）。tone で色を付ける */
  status?: { text: string; tone?: 'good' | 'bug' };
}

/** ブランチの下に並べるコミット（§10 実行されたカード・使用者・作業対象は全員に公開）。並び順は渡された順のまま（CI/CD で適用された順に渡し、上を古くする） */
export interface BranchHistory {
  /** 全スプリントのコミット。レビューしたコミットを引くので、sprint で絞るときも全部渡す */
  commits: SharedView['commits'];
  /** このスプリントのコミットだけを出す。省くと全スプリントを、スプリントの見出しを挟んで出す */
  sprint?: number;
  progress?: SharedView['progress'];
  players: SharedView['players'];
  myId: string;
}

interface Props {
  rows: readonly BranchRow[];
  aside?: ReactNode;
  history?: BranchHistory;
  commitPicker?: CommitPicker | undefined;
}

export interface CommitPicker {
  ids: ReadonlySet<number>;
  onSelect: (id: number) => void;
}

export function Branches({ rows, aside, history, commitPicker }: Props) {
  // 開いた詳細の順。最後のものを出し、‹ で1つ前に戻る
  const [opened, setOpened] = useState<number[]>([]);
  const names = new Map(history?.players.map((p) => [p.id, p.id === history.myId ? 'あなた' : p.name]));
  const shown = history?.commits.filter((c) => history.sprint === undefined || c.sprint === history.sprint) ?? [];
  const selected = history?.commits.find((c) => c.id === opened.at(-1));
  const reviewed = history?.commits.find((c) => selected?.result?.kind === 'REVIEW' && c.id === selected.result.commitId);

  return (
    <Panel title="進捗" aside={aside}>
      {rows.map((row) => (
        <Branch key={row.area} row={row}>
          {history && (
            <BranchCommits area={row.area} commits={shown.filter((c) => isOnBranch(c, row.area))} names={names}
              showSprints={history.sprint === undefined}
              sprintGains={history.progress === undefined ? undefined : sprintGains(history.progress, row.area)}
              commitPicker={commitPicker} onSelect={(id) => setOpened([id])} />
          )}
        </Branch>
      ))}
      {selected !== undefined && (
        <CommitDetailSheet commit={selected} reviewed={reviewed} names={names}
          onOpen={(id) => setOpened([...opened, id])}
          onBack={opened.length > 1 ? () => setOpened(opened.slice(0, -1)) : undefined}
          onClose={() => setOpened([])} />
      )}
    </Panel>
  );
}

function sprintGains(progress: SharedView['progress'], area: Area): ReadonlyMap<number, number> {
  return new Map(progress.map(({ sprint, areas }, index) => {
    const done = areas.find((entry) => entry.area === area)?.done ?? 0;
    const previous = progress[index - 1]?.areas.find((entry) => entry.area === area)?.done ?? 0;
    return [sprint, done - previous] as const;
  }));
}

function Branch({ row, children }: { row: BranchRow; children?: ReactNode }) {
  const after = Math.min(row.required, row.preview ?? row.done);
  const gained = row.before === undefined ? 0 : row.done - row.before;
  return (
    <div className={`branch lane-${row.area}${row.selected ? ' is-selected' : ''}`}>
      <span className="branch-line">
        <span className="branch-name">
          <span className="branch-mark" aria-hidden="true">
            {row.selected ? '*' : ''}
          </span>
          <BranchIcon />
          feature/{AREA_CODES[row.area]}
        </span>
        {row.status !== undefined && (
          <span className={row.status.tone === undefined ? 'branch-status' : `branch-status tone-${row.status.tone}`}>
            {row.status.text}
          </span>
        )}
      </span>
      <span className="branch-cells-line">
        <span className="branch-cells" style={{ '--cells': row.required } as CSSProperties} aria-hidden="true">
          {Array.from({ length: row.required }, (_, k) => (
            <span key={k} className={`cell ${cellState(k, row.done, row.before, after)}`} />
          ))}
        </span>
        <span>{after > row.done ? `${row.done}→${after}/${row.required}` : `${row.done}/${row.required}`}</span>
        {gained > 0 && <b className="branch-gain">+{gained}</b>}
      </span>
      {children}
    </div>
  );
}

/** k 番目のマスの状態（CSS のクラス名） */
function cellState(k: number, done: number, before: number | undefined, after: number): string {
  if (k < (before ?? done)) return 'is-done';
  if (k < done) return 'is-gained';
  if (k < after) return 'is-preview';
  return '';
}
