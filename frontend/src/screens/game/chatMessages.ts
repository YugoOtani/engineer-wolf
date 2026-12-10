// チャットのメッセージを、相手ごとの会話に分ける。全員宛て（共有データ）と2人だけ（個人データ）を合わせて扱う

import type { PrivateView, SharedView } from '../../api.ts';

export interface ChatEntry {
  id: number;
  playerId: string;
  /** 2人だけのメッセージの受け取った人。全員宛てなら undefined */
  to?: string;
  message: string;
}

/** 会話の相手。全員宛ては ALL、2人だけなら相手のプレイヤーID */
export type Conversation = 'ALL' | string;

/** 自分が見られるメッセージを、送った順に並べる */
export function allMessages(shared: SharedView, me: PrivateView): ChatEntry[] {
  return [...shared.chat, ...me.directMessages].sort((a, b) => a.id - b.id);
}

export function conversationOf(entry: ChatEntry, myId: string): Conversation {
  if (entry.to === undefined) return 'ALL';
  return entry.playerId === myId ? entry.to : entry.playerId;
}

/** 会話ごとに、どこまで読んだか（読んだ最後のメッセージの id） */
export type SeenMarks = Partial<Record<Conversation, number>>;

/** まだ読んでいない、ほかの人からのメッセージの数 */
export function unreadCount(entries: readonly ChatEntry[], seen: SeenMarks, myId: string, conversation?: Conversation): number {
  return entries.filter((entry) => {
    const of = conversationOf(entry, myId);
    return entry.playerId !== myId && (conversation === undefined || of === conversation) && entry.id > (seen[of] ?? 0);
  }).length;
}
