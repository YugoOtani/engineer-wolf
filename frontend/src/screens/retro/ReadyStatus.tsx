// 誰が振り返りを終えて準備完了にしたか。全員がそろうと次に進む

import type { SharedView } from '../../api.ts';

export function ReadyStatus({ players, myId }: { players: SharedView['players']; myId: string }) {
  return (
    <ul>
      {players.map((p) => (
        <li key={p.id}>
          {p.name}
          {p.id === myId && '（あなた）'}: {p.ready ? '準備完了' : '話し合い中'}
          {!p.canMerge && '（マージ権限なし）'}
          {!p.connected && '（オフライン）'}
        </li>
      ))}
    </ul>
  );
}
