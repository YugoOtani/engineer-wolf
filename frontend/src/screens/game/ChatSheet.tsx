// 全員向けのチャットを画面いっぱいに出す

import { useEffect, useRef } from 'react';

import type { SharedView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import type { Session } from '../../session.ts';
import { ChatForm } from './ChatForm.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  lastSeen: number;
  onSeen: (id: number) => void;
  onChanged: () => void;
  onClose: () => void;
}

export function ChatSheet({ session, shared, lastSeen, onSeen, onChanged, onClose }: Props) {
  const entries = shared.chat;
  const myId = session.playerId;
  const names = new Map(shared.players.map((p) => [p.id, p.id === myId ? 'あなた' : p.name]));
  const last = entries.at(-1)?.id ?? 0;
  const logEnd = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (last > lastSeen) onSeen(last);
  }, [last, lastSeen, onSeen]);
  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: 'end' });
  }, [last]);

  return (
    <div className="chat-sheet" role="dialog" aria-modal="true" aria-label="チャット">
      <SheetHeader title="チャット" onClose={onClose} />
      <ol className="chat-log">
        {entries.length === 0 && <li className="chat-empty">まだメッセージはありません</li>}
        {entries.map((entry) => (
          <li key={entry.id} className={entry.playerId === myId ? 'chat-message is-mine' : 'chat-message'}>
            <span className="chat-author">{names.get(entry.playerId)}</span>
            <span className="chat-text">{entry.message}</span>
          </li>
        ))}
        <li ref={logEnd} aria-hidden="true" />
      </ol>
      <ChatForm session={session} turn={shared.turn} onChanged={onChanged} />
    </div>
  );
}
