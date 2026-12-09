// 開発領域ごとの進捗（§3、§10 全員に公開）を、ブランチのように並べる。1工数を1マスで出す。
// - before: それより前のマスを薄くする（振り返りで、そのスプリントに増えた分を濃く見せる）
// - preview: 出したあとの進捗の見込み。増える分を枠だけのマスで重ねる（カードを選んでいるとき）

import type { CSSProperties, ReactNode } from 'react';

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { AREA_CODES } from '../../labels.ts';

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

export function Branches({ rows, aside }: { rows: readonly BranchRow[]; aside?: ReactNode }) {
  return (
    <Panel title="進捗" aside={aside}>
      {rows.map((row) => (
        <Branch key={row.area} row={row} />
      ))}
    </Panel>
  );
}

function Branch({ row }: { row: BranchRow }) {
  const after = Math.min(row.required, row.preview ?? row.done);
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
      </span>
    </div>
  );
}

/** k 番目のマスの状態（CSS のクラス名） */
function cellState(k: number, done: number, before: number | undefined, after: number): string {
  if (k < (before ?? 0)) return 'is-before';
  if (k < done) return 'is-done';
  if (k < after) return 'is-preview';
  return '';
}

function BranchIcon() {
  return (
    <svg
      className="branch-icon"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="7" r="2.5" />
      <path d="M6 7.5v9M18 9.5c0 5-12 3-12 7" />
    </svg>
  );
}
