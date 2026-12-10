// 準備完了にするボタンと、取り消すボタン（§9 Phase 6）。押したら onChanged を呼び、状態を取り直してもらう。
// 全員の準備の状況を並べ、自分が準備完了かどうか、誰を待っているかをひと目で分かるようにする

import type { SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';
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
  const readyCount = players.filter((p) => p.ready).length;
  function changeReady() {
    void send({ kind: ready ? 'UNREADY' : 'READY' });
  }

  return (
    <Dock label="準備完了" done={ready}>
      <h2 className="dock-title">
        {ready ? <><span className="dock-check">✔</span> あなたは準備完了です</> : '話し合いが終わったら準備完了にしてください'}
      </h2>
      <p className="ready-count">準備完了 {readyCount}/{players.length}人</p>
      <ul className="ready-members" aria-label="全員の準備">
        {players.map((p) => (
          <li key={p.id} className={p.ready ? 'is-ready' : undefined}>
            <span aria-hidden="true">{p.ready ? '✔' : '…'}</span>
            {p.id === session.playerId ? 'あなた' : p.name}
            <span className="visually-hidden">{p.ready ? '準備完了' : 'まだ'}</span>
            {!p.connected && <span className="player-tag-offline">オフライン</span>}
          </li>
        ))}
      </ul>
      {ready ? (
        <button type="button" className="button-secondary" disabled={pending} onClick={changeReady}>取り消して話を続ける</button>
      ) : (
        <button type="button" className="button-primary" disabled={pending} onClick={changeReady}>準備完了にする</button>
      )}
      <ErrorMessage message={error} />
    </Dock>
  );
}
