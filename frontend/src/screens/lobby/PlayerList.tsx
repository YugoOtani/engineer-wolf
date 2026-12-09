// 参加者の一覧（参加した順）。ホストと自分、画面を開いていない人に印を付ける

import type { SharedView } from '../../api.ts';

interface Props {
  players: SharedView['players'];
  hostId: string;
  myId: string;
}

export function PlayerList({ players, hostId, myId }: Props) {
  return (
    <>
      <p>参加者（{players.length}人）</p>
      <ul>
        {players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === hostId && '（ホスト）'}
            {p.id === myId && '（あなた）'}
            {!p.connected && '（オフライン）'}
          </li>
        ))}
      </ul>
    </>
  );
}
