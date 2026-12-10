// 右上のチャットボタンに、まだ読んでいない数と、チャットを開く関数を渡す。null ならチャットを使えない（開始前・終了後）

import { createContext } from 'react';

export interface ChatControl {
  unread: number;
  open: () => void;
}

export const ChatContext = createContext<ChatControl | null>(null);
