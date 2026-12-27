// メニュー。開くとすぐ役職一覧（このゲームの構成と能力）を出し、その下にロビーに戻るボタン（最初の画面に戻る）を出す。右上の × で閉じる

import type { SharedView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import { LeaveButton } from './LeaveButton.tsx';
import { RoleList } from './RoleList.tsx';

interface Props {
  shared: SharedView;
  onClose: () => void;
  onLeave: () => void;
}

export function GameMenu({ shared, onClose, onLeave }: Props) {
  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label="メニュー">
      <div className="private-sheet-inner">
        <SheetHeader title="メニュー" detail={`ゲームID ${shared.gameId}`} onClose={onClose} focusClose />
        <RoleList settings={shared.settings} />
        <section aria-labelledby="menu-players">
          <h2 id="menu-players">ユーザー一覧</h2>
          <ul className="ready-members">
            {shared.players.map((player) => (
              <li key={player.id}>{player.name} {!player.connected && <span className="player-tag-offline">オフライン</span>}</li>
            ))}
          </ul>
        </section>
        <div className="private-sheet-actions">
          <LeaveButton onLeave={onLeave} />
        </div>
      </div>
    </div>
  );
}
