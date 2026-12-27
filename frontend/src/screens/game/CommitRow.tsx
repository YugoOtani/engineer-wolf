// ブランチに積んだコミットの1行（点、ハッシュ、メッセージ、作業者）。押すとそのコミットを選ぶ。
// 色はブランチ（lane-*）の色を使うので、lane-* の付いた要素の中に置く

import type { SharedView } from '../../api.ts';
import { commitHash, commitSubject } from '../../commitText.ts';

interface Props {
  commit: SharedView['commits'][number];
  /** 作業した人の名前（自分なら「あなた」） */
  author: string | undefined;
  onSelect: () => void;
  picking?: boolean;
}

export function CommitRow({ commit, author, onSelect, picking }: Props) {
  return (
    <button type="button" className={picking ? 'commit is-pickable' : 'commit'} onClick={onSelect}>
      <span className="commit-dot" aria-hidden="true" />
      <span className="commit-hash">{commitHash(commit.id)}</span>
      <span className="commit-message">{commitSubject(commit)}</span>
      <span className="commit-author">{author}{picking && <strong className="commit-pick">選ぶ</strong>}</span>
    </button>
  );
}
