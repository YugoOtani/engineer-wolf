// 参加者の一覧（参加した順）。ホストと自分、画面を開いていない人に印を付ける

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';

interface Props {
  players: SharedView['players'];
  hostId: string;
  myId: string;
}

export function PlayerList({ players, hostId, myId }: Props) {
  return (
    <Panel title="参加者" aside={`${players.length}人`}>
      <ul className="player-list">
        {players.map((p) => (
          <li key={p.id} className="player-row">
            <span>{p.id === myId ? `${p.name}（あなた）` : p.name}</span>
            <span className="player-tags">
              {p.id === hostId && <span className="player-tag-host">ホスト</span>}
              {!p.connected && <span className="player-tag-offline">オフライン</span>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
