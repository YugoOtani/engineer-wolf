// 自分だけの情報（鍵ボタンで開く裏面）。役職、自分が仕込んだバグ、本人宛ての通知。
// 画面いっぱいに出し、右上の × で閉じる

import type { PrivateView, SharedView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import { MyInjections } from './MyInjections.tsx';
import { MyRole } from './MyRole.tsx';
import { Notices } from './Notices.tsx';

interface Props {
  me: PrivateView;
  commits: SharedView['commits'];
  onClose: () => void;
}

export function PrivateSheet({ me, commits, onClose }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label="自分だけの情報">
      <div className="private-sheet-inner">
        {/* 開いたらすぐ閉じられるように、× に移る */}
        <SheetHeader onClose={onClose} focusClose />
        <MyRole role={me.role} specialty={me.specialty} />
        <Notices notices={me.notices} />
        <MyInjections ids={me.injectedCommitIds} commits={commits} />
      </div>
    </div>
  );
}
