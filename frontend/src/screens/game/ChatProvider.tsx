// チャットの状態（開いているか、どこまで読んだか）を持ち、右上のチャットボタン（ChatButton）に渡す。
// フェーズが変わってもチャットを開いたままにするため、フェーズごとの画面より外側の InGame に置く。
// 開いたら、チャットを画面いっぱいに出す。chatting が false（開始前・終了後）なら、ボタンを出さない

import { useState, type ReactNode } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';
import { ChatContext } from './chatContext.ts';
import { allMessages, unreadCount, type SeenMarks } from './chatMessages.ts';
import { ChatSheet } from './ChatSheet.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  chatting: boolean;
  onChanged: () => void;
  children: ReactNode;
}

export function ChatProvider({ session, shared, me, chatting, onChanged, children }: Props) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useStoredValue<SeenMarks>(`engineer-wolf:chat-seen:${session.gameId}:${session.playerId}`, {});
  const entries = allMessages(shared, me);
  const unread = unreadCount(entries, seen, session.playerId);

  return (
    <ChatContext.Provider value={chatting ? { unread, open: () => setOpen(true) } : null}>
      {children}
      {chatting && open && (
        <ChatSheet session={session} shared={shared} entries={entries} seen={seen} onSeen={setSeen}
          onChanged={onChanged} onClose={() => setOpen(false)} />
      )}
    </ChatContext.Provider>
  );
}
