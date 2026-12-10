// 準備完了にする質問と、取り消すボタン（§9 Phase 6）。押したら onChanged を呼び、状態を取り直してもらう

import type { SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { OptionList } from '../../components/OptionList.tsx';
import type { Session } from '../../session.ts';
import { PendingPlayers } from '../game/PendingPlayers.tsx';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  session: Session;
  turn: number;
  /** 自分が準備完了にしているか */
  ready: boolean;
  players: SharedView['players'];
  onChanged: () => void;
}

export function ReadyForm({ session, turn, ready, players, onChanged }: Props) {
  const { send, pending, error } = useGameCommand(session, turn, onChanged);
  function changeReady() {
    void send({ kind: ready ? 'UNREADY' : 'READY' });
  }

  if (ready) {
    return (
      <Dock label="準備完了" done>
        <h2 className="dock-title">
          <span className="dock-check">✔</span> 準備完了
        </h2>
        <PendingPlayers players={players} isDone={(p) => p.ready} />
        <button type="button" className="button-quiet" disabled={pending} onClick={changeReady}>
          まだ話す
        </button>
        <ErrorMessage message={error} />
      </Dock>
    );
  }
  return (
    <Dock label="準備完了にする">
      <OptionList options={[{ key: 'ready', label: '準備完了', disabled: pending }]} onSelect={changeReady} />
      <ErrorMessage message={error} />
    </Dock>
  );
}
