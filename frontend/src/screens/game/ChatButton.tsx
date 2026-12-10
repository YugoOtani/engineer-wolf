// 右上のチャットボタン。吹き出しのアイコンと、まだ読んでいない数を出す。チャットを使えないときは出さない

import { useContext } from 'react';

import { ChatContext } from './chatContext.ts';

export function ChatButton() {
  const chat = useContext(ChatContext);
  if (chat === null) return null;
  return (
    <button type="button" className="lock-button" aria-label={chat.unread > 0 ? `チャット（未読 ${chat.unread}件）` : 'チャット'}
      onClick={chat.open}>
      <ChatIcon />
      {chat.unread > 0 && <span className="badge lock-badge" aria-hidden="true">{chat.unread}</span>}
    </button>
  );
}

function ChatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
    </svg>
  );
}
