// メニュー。役職一覧（このゲームの構成と能力）と、最初の画面に戻るボタンを出す

import { useState } from 'react';

import type { SharedView } from '../../api.ts';
import { LeaveButton } from './LeaveButton.tsx';
import { RoleList } from './RoleList.tsx';

interface Props {
  shared: SharedView;
  onClose: () => void;
  onLeave: () => void;
}

export function GameMenu({ shared, onClose, onLeave }: Props) {
  const [showRoles, setShowRoles] = useState(false);

  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label={showRoles ? '役職一覧' : 'メニュー'}>
      <div className="private-sheet-inner">
        {showRoles ? <RoleList settings={shared.settings} /> : (
          <nav className="menu-list" aria-label="メニュー">
            <button type="button" className="button-secondary" onClick={() => setShowRoles(true)}>役職一覧</button>
          </nav>
        )}
        <div className="private-sheet-actions">
          <button type="button" className="button-secondary" onClick={showRoles ? () => setShowRoles(false) : onClose} autoFocus>
            {showRoles ? '戻る' : '閉じる'}
          </button>
          {!showRoles && <LeaveButton onLeave={onLeave} />}
        </div>
      </div>
    </div>
  );
}
