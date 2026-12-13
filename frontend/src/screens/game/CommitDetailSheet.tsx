// コミットの詳細（§10 全員に公開する分だけ）。進捗のブランチの下のコミットを押すと画面いっぱいに出し、右上の × で閉じる。
// レビューなら、レビューしたコミット（前のスプリントのもの）をその下に出し、押すとその詳細へ進む

import type { SharedView } from '../../api.ts';
import { ReviewList, type ReviewItem } from '../../components/ReviewList.tsx';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import { commitHash, commitMessage, commitResult } from '../../commitText.ts';
import { AREA_CODES, CARD_LABELS, isImplementation } from '../../labels.ts';
import { CommitRow } from './CommitRow.tsx';

type Commit = SharedView['commits'][number];

interface Props {
  commit: Commit;
  /** レビューしたコミット。レビューでなければ undefined */
  reviewed: Commit | undefined;
  /** プレイヤーの ID から、出す名前（自分なら「あなた」） */
  names: ReadonlyMap<string, string>;
  onOpen: (id: number) => void;
  /** 前に開いていた詳細へ戻る。なければ ‹ を出さない */
  onBack: (() => void) | undefined;
  onClose: () => void;
}

export function CommitDetailSheet({ commit, reviewed, names, onOpen, onBack, onClose }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label={`コミット ${commitHash(commit.id)}`}>
      <div className="private-sheet-inner commit-detail">
        <SheetHeader title={commitHash(commit.id)} onClose={onClose} onBack={onBack} focusClose />
        <p className={`commit-detail-message lane-${commit.area}`}>{commitMessage(commit)}</p>
        <ReviewList items={detailItems(commit, names.get(commit.playerId) ?? '')} />
        {reviewed !== undefined && (
          <section className={`commit-detail-reviewed lane-${reviewed.area}`}>
            <h2 className="commit-detail-sub">レビューしたコミット（Sprint {reviewed.sprint}）</h2>
            <CommitRow commit={reviewed} author={names.get(reviewed.playerId)} onSelect={() => onOpen(reviewed.id)} />
          </section>
        )}
      </div>
    </div>
  );
}

function detailItems(commit: Commit, author: string): ReviewItem[] {
  return [
    { name: 'ブランチ', value: `feature/${AREA_CODES[commit.area]}` },
    { name: '作業者', value: author },
    { name: 'スプリント', value: `Sprint ${commit.sprint}` },
    { name: 'カード', value: CARD_LABELS[commit.card] },
    ...(isImplementation(commit.card) ? [{ name: '進捗', value: `+${commit.progress}` }] : []),
    { name: 'CI/CD', value: commitResult(commit) ?? 'マージ済み' },
  ];
}
