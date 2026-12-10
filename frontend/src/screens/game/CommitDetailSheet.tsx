// コミットの詳細（§10 全員に公開する分だけ）。進捗のブランチの下のコミットを押すと画面いっぱいに出し、右上の × で閉じる

import type { SharedView } from '../../api.ts';
import { ReviewList, type ReviewItem } from '../../components/ReviewList.tsx';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import { commitHash, commitMessage, commitResult } from '../../commitText.ts';
import { AREA_CODES, CARD_LABELS, isImplementation } from '../../labels.ts';

type Commit = SharedView['commits'][number];

interface Props {
  commit: Commit;
  /** 作業した人の名前（自分なら「あなた」） */
  author: string;
  onClose: () => void;
}

export function CommitDetailSheet({ commit, author, onClose }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label={`コミット ${commitHash(commit.id)}`}>
      <div className="private-sheet-inner commit-detail">
        <SheetHeader title={commitHash(commit.id)} onClose={onClose} focusClose />
        <p className={`commit-detail-message lane-${commit.area}`}>{commitMessage(commit)}</p>
        <ReviewList items={detailItems(commit, author)} />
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
