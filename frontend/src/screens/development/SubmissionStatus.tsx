// 誰がこのスプリントのカードを出したか。何を出したかは、全員がそろうまで見えない（§9 Phase 4）

import type { SharedView } from '../../api.ts';

export function SubmissionStatus({ players, myId }: { players: SharedView['players']; myId: string }) {
  return (
    <ul>
      {players.map((p) => (
        <li key={p.id}>
          {p.name}
          {p.id === myId && '（あなた）'}: {p.submitted ? '提出済み' : '考え中'}
          {!p.canMerge && '（マージ権限なし）'}
          {!p.connected && '（オフライン）'}
        </li>
      ))}
    </ul>
  );
}
