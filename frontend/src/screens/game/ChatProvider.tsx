// チャットの状態（開いているか、どこまで読んだか）を持ち、右上のチャットボタン（ChatButton）に渡す。
// フェーズが変わってもチャットを開いたままにするため、フェーズごとの画面より外側の InGame に置く。
// 開いたら、チャットを画面いっぱいに出す。chatting が false（開始前・終了後）なら、ボタンを出さない

import { useState, type ReactNode } from 'react';

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';
import { ChatContext } from './chatContext.ts';
import { ChatSheet } from './ChatSheet.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  chatting: boolean;
  onChanged: () => void;
  children: ReactNode;
}

export function ChatProvider({ session, shared, chatting, onChanged, children }: Props) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useStoredValue<{ ALL?: number }>(`engineer-wolf:chat-seen:${session.gameId}:${session.playerId}`, {});
  const lastSeen = seen.ALL ?? 0;
  const unread = shared.chat.filter((entry) => entry.playerId !== session.playerId && entry.id > lastSeen).length;

  return (
    <ChatContext.Provider value={chatting ? { unread, open: () => setOpen(true) } : null}>
      {children}
      {chatting && open && (
        <ChatSheet session={session} shared={shared} lastSeen={lastSeen} onSeen={(id) => setSeen({ ALL: id })}
          onChanged={onChanged} onClose={() => setOpen(false)} />
      )}
    </ChatContext.Provider>
  );
}
