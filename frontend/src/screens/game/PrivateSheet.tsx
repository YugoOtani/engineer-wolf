// 自分だけの情報（鍵ボタンで開く裏面）。役職、自分が仕込んだバグ、本人宛ての通知。
// 画面いっぱいに出し、「伏せる」で閉じる。最初の画面に戻るボタンもここに置く

import type { PrivateView, SharedView } from '../../api.ts';
import { CARD_LABELS } from '../../labels.ts';
import { LeaveButton } from './LeaveButton.tsx';
import { MyInjections } from './MyInjections.tsx';
import { MyRole } from './MyRole.tsx';
import { Notices } from './Notices.tsx';

interface Props {
  me: PrivateView;
  commits: SharedView['commits'];
  onClose: () => void;
  onLeave: () => void;
}

export function PrivateSheet({ me, commits, onClose, onLeave }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label="自分だけの情報">
      <div className="private-sheet-inner">
        <MyRole role={me.role} specialty={me.specialty} />
        {me.hand.length > 0 && <article className="card">
          <h2 className="card-head">手札</h2>
          <ol className="card-body">{me.hand.map((card, index) => <li key={index}>{CARD_LABELS[card]}</li>)}</ol>
        </article>}
        <MyInjections ids={me.injectedCommitIds} commits={commits} />
        <Notices notices={me.notices} />
        <div className="private-sheet-actions">
          {/* 開いたらすぐ閉じられるように、伏せるボタンに移る */}
          <button type="button" className="button-secondary" onClick={onClose} autoFocus>
            伏せる
          </button>
          <LeaveButton onLeave={onLeave} />
        </div>
      </div>
    </div>
  );
}
