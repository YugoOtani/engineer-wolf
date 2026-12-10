// 自分だけの情報（鍵ボタンで開く裏面）。役職、自分が仕込んだバグ、本人宛ての通知。
// 画面いっぱいに出し、「伏せる」で閉じる

import type { PrivateView, SharedView } from '../../api.ts';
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
        <MyRole role={me.role} specialty={me.specialty} />
        <Notices notices={me.notices} />
        <MyInjections ids={me.injectedCommitIds} commits={commits} />
        <div className="private-sheet-actions">
          {/* 開いたらすぐ閉じられるように、伏せるボタンに移る */}
          <button type="button" className="button-secondary" onClick={onClose} autoFocus>
            伏せる
          </button>
        </div>
      </div>
    </div>
  );
}
