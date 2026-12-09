// まだ済ませていない人（提出していない、準備完了にしていない）。自分が済ませたあと、誰を待っているかを出す

import type { SharedView } from '../../api.ts';

type Player = SharedView['players'][number];

interface Props {
  players: SharedView['players'];
  /** その人が済ませたか */
  isDone: (player: Player) => boolean;
}

export function PendingPlayers({ players, isDone }: Props) {
  return (
    <ul className="pending-players" aria-label="待っている人">
      {players
        .filter((p) => !isDone(p))
        .map((p) => (
          <li key={p.id}>
            <ClockIcon />
            {p.name}
            {!p.connected && <span className="player-tag-offline">オフライン</span>}
          </li>
        ))}
    </ul>
  );
}

function ClockIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
