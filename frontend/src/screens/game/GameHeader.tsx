// ゲーム中の見出し。「Sprint 4/8」と進み具合、チャットのボタン、自分だけの情報を開く鍵ボタン、メニューのボタン

import type { ReactNode } from 'react';

import { ChatButton } from './ChatButton.tsx';

interface Props {
  sprint: number;
  sprintCount: number;
  status?: ReactNode;
  /** まだ見ていない本人宛ての通知の数。1件以上なら鍵ボタンに数を出す */
  unseenNotices?: number;
  /** undefined なら鍵ボタンを出さない */
  onOpenPrivate?: () => void;
  onOpenMenu: () => void;
}

export function GameHeader({ sprint, sprintCount, status, unseenNotices = 0, onOpenPrivate, onOpenMenu }: Props) {
  return (
    <header className="game-header">
      <h1 className="game-title">
        Sprint {sprint}/{sprintCount}
      </h1>
      <span className="game-status">
        {status}
        <ChatButton />
        {onOpenPrivate !== undefined && (
          <button type="button" className="lock-button" aria-label={unseenNotices > 0 ? `自分だけの情報を見る（新しい通知 ${unseenNotices}件）` : '自分だけの情報を見る'}
            onClick={onOpenPrivate}>
            <LockIcon />
            {unseenNotices > 0 && <span className="badge lock-badge" aria-hidden="true">{unseenNotices}</span>}
          </button>
        )}
        <button type="button" className="lock-button" aria-label="メニュー" onClick={onOpenMenu}>
          <MenuIcon />
        </button>
      </span>
    </header>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
