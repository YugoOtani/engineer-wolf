// チャットを画面いっぱいに出す。上で相手（全員、または1人）を選び、その会話を読んで送る

import { useEffect, useRef, useState } from 'react';

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { ChatForm } from './ChatForm.tsx';
import { conversationOf, unreadCount, type ChatEntry, type Conversation, type SeenMarks } from './chatMessages.ts';

interface Props {
  session: Session;
  shared: SharedView;
  entries: ChatEntry[];
  seen: SeenMarks;
  onSeen: (seen: SeenMarks) => void;
  onChanged: () => void;
  onClose: () => void;
}

export function ChatSheet({ session, shared, entries, seen, onSeen, onChanged, onClose }: Props) {
  const [conversation, setConversation] = useState<Conversation>('ALL');
  const myId = session.playerId;
  const names = new Map(shared.players.map((p) => [p.id, p.id === myId ? 'あなた' : p.name]));
  const shown = entries.filter((entry) => conversationOf(entry, myId) === conversation);
  const others = shared.players.filter((p) => p.id !== myId);
  useMarkSeen(shown, conversation, seen, onSeen);
  const logEnd = useScrollToEnd(shown.length, conversation);

  return (
    <div className="chat-sheet" role="dialog" aria-modal="true" aria-label="チャット">
      <div className="chat-sheet-head">
        <h2>チャット</h2>
        <button type="button" className="chat-close" onClick={onClose}>閉じる</button>
      </div>
      <div className="chat-tabs" role="tablist" aria-label="相手">
        {(['ALL', ...others.map((p) => p.id)] as const).map((id) => {
          const unread = unreadCount(entries, seen, myId, id);
          return (
            <button key={id} type="button" role="tab" className="chat-tab" aria-selected={id === conversation}
              onClick={() => setConversation(id)}>
              {id === 'ALL' ? '全員' : names.get(id)}
              {unread > 0 && <span className="badge">{unread}</span>}
            </button>
          );
        })}
      </div>
      <ol className="chat-log">
        {shown.length === 0 && <li className="chat-empty">まだメッセージはありません</li>}
        {shown.map((entry) => (
          <li key={entry.id} className={entry.playerId === myId ? 'chat-message is-mine' : 'chat-message'}>
            <span className="chat-author">{names.get(entry.playerId)}</span>
            <span className="chat-text">{entry.message}</span>
          </li>
        ))}
        <li ref={logEnd} aria-hidden="true" />
      </ol>
      <ChatForm session={session} turn={shared.turn} to={conversation === 'ALL' ? undefined : conversation}
        placeholder={conversation === 'ALL' ? '全員へのメッセージ' : `${names.get(conversation)}だけへのメッセージ`}
        onChanged={onChanged} />
    </div>
  );
}

/** 開いている会話の最後のメッセージまでを読んだことにする */
function useMarkSeen(shown: ChatEntry[], conversation: Conversation, seen: SeenMarks, onSeen: (seen: SeenMarks) => void) {
  const last = shown.at(-1)?.id ?? 0;
  useEffect(() => {
    if (last > (seen[conversation] ?? 0)) onSeen({ ...seen, [conversation]: last });
  }, [last, conversation, seen, onSeen]);
}

/** メッセージが増えたときと会話を切り替えたときに、いちばん新しいメッセージまでスクロールする */
function useScrollToEnd(count: number, conversation: Conversation) {
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [count, conversation]);
  return end;
}
