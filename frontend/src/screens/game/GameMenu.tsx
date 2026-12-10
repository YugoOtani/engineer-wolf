// メニュー。役職一覧（このゲームの構成と能力）と、最初の画面に戻るボタンを出す。右上の × で閉じ、役職一覧からは ‹ でメニューに戻る

import { useState } from 'react';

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
  const [showRoles, setShowRoles] = useState(false);

  return (
    <div className="private-sheet" role="dialog" aria-modal="true" aria-label={showRoles ? '役職一覧' : 'メニュー'}>
      <div className="private-sheet-inner">
        <SheetHeader title={showRoles ? undefined : 'メニュー'} onClose={onClose}
          onBack={showRoles ? () => setShowRoles(false) : undefined} focusClose />
        {showRoles ? <RoleList settings={shared.settings} /> : (
          <nav className="menu-list" aria-label="メニュー">
            <button type="button" className="button-secondary" onClick={() => setShowRoles(true)}>役職一覧</button>
          </nav>
        )}
        {!showRoles && (
          <div className="private-sheet-actions">
            <LeaveButton onLeave={onLeave} />
          </div>
        )}
      </div>
    </div>
  );
}
