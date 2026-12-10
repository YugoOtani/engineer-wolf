// 画面のいちばん下に置くチャットの入口。目立たないように細くし、まだ読んでいない数だけを出す。
// タップすると、チャットを画面いっぱいに開く。フェーズが変わっても開いたままにするため、InGame に置く

import { useState } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';
import { allMessages, unreadCount, type SeenMarks } from './chatMessages.ts';
import { ChatSheet } from './ChatSheet.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  onChanged: () => void;
}

export function ChatBar({ session, shared, me, onChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useStoredValue<SeenMarks>(`engineer-wolf:chat-seen:${session.gameId}:${session.playerId}`, {});
  const entries = allMessages(shared, me);
  const unread = unreadCount(entries, seen, session.playerId);

  return (
    <>
      <button type="button" className="chat-bar" onClick={() => setOpen(true)}>
        チャット
        {unread > 0 && <span className="badge" aria-label={`未読 ${unread}件`}>{unread}</span>}
      </button>
      {open && (
        <ChatSheet session={session} shared={shared} entries={entries} seen={seen} onSeen={setSeen}
          onChanged={onChanged} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
