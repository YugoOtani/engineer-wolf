// ゲーム中の見出し。「Sprint 4/8 開発」と進み具合、自分だけの情報を開く鍵ボタン

import type { ReactNode } from 'react';

interface Props {
  sprint: number;
  sprintCount: number;
  phaseLabel: string;
  status?: ReactNode;
  /** undefined なら鍵ボタンを出さない */
  onOpenPrivate?: () => void;
}

export function GameHeader({ sprint, sprintCount, phaseLabel, status, onOpenPrivate }: Props) {
  return (
    <header className="game-header">
      <h1 className="game-title">
        Sprint {sprint}/{sprintCount} <small>{phaseLabel}</small>
      </h1>
      <span className="game-status">
        {status}
        {onOpenPrivate !== undefined && (
          <button type="button" className="lock-button" aria-label="自分だけの情報を見る" onClick={onOpenPrivate}>
            <LockIcon />
          </button>
        )}
      </span>
    </header>
  );
}

function LockIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
