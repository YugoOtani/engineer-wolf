// 進行段階に合った画面を出す

import type { Session } from '../../session.ts';
import { Development } from '../development/Development.tsx';
import { Election } from '../election/Election.tsx';
import { Lobby } from '../lobby/Lobby.tsx';
import { Result } from '../result/Result.tsx';
import { Retro } from '../retro/Retro.tsx';
import { Management } from '../management/Management.tsx';
import { Planning } from '../planning/Planning.tsx';
import { Resolution } from '../resolution/Resolution.tsx';
import type { GameState } from './useGameState.ts';

interface Props {
  session: Session;
  state: GameState;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  /** ゲームから抜けたあと（最初の画面に戻るとき）に呼ぶ */
  onLeave: () => void;
}

export function PhaseScreen({ session, state, onChanged, onLeave }: Props) {
  const sprint = { session, shared: state.shared, me: state.private, onChanged, onLeave };
  const key = state.shared.turn;
  switch (state.shared.phase) {
    case 'LOBBY':
      return <Lobby session={session} shared={state.shared} onChanged={onChanged} onLeave={onLeave} />;
    case 'ELECTION': return <Election key={key} {...sprint} />;
    case 'PLANNING': return <Planning key={key} {...sprint} />;
    case 'MANAGEMENT': return <Management key={key} {...sprint} />;
    case 'DEVELOPMENT': return <Development key={key} {...sprint} />;
    case 'RESOLUTION': return <Resolution key={key} {...sprint} />;
    case 'RETRO': return <Retro key={key} {...sprint} />;
    case 'FINISHED':
      return <Result session={session} shared={state.shared} onLeave={onLeave} />;
  }
}
