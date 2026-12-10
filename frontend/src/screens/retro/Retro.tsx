// 振り返り（§9 Phase 6）。スプリントの結果（各領域の進捗と、その下に並べたそのスプリントのコミット、テスト結果）を見て話し合い、準備完了にする。
// テストはコミットに混ぜず、別の表にする。進捗の右上の S1〜S4 のボタンで、前のスプリントの結果にも切り替えられる。
// 全員がそろうとサーバーがスプリントを終え、次のスプリントの開発フェーズに進む（最終スプリントならリリース判定をして終わる）

import { useState } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { Branches } from '../game/Branches.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import { ReadyForm } from './ReadyForm.tsx';
import { sprintRows } from './sprintRows.ts';
import { SprintTabs } from './SprintTabs.tsx';
import { TestResults } from './TestResults.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  onLeave: () => void;
}

export function Retro({ session, shared, me, onChanged, onLeave }: Props) {
  const [viewSprint, setViewSprint] = useState(shared.sprint);
  const ready = shared.players.find((p) => p.id === session.playerId)?.ready ?? false;
  const readyCount = shared.players.filter((p) => p.ready).length;
  const commits = shared.commits.filter((c) => c.sprint === viewSprint);

  return (
    <GameScreen
      shared={shared}
      me={me}
      session={session}
      phaseLabel="振り返り"
      status={
        <>
          準備 <b>{readyCount}/{shared.players.length}</b>
        </>
      }
      onLeave={onLeave}
    >
      <Branches
        rows={sprintRows(shared.areas, shared.progress, viewSprint)}
        aside={<SprintTabs count={shared.sprint} current={viewSprint} onSelect={setViewSprint} />}
        history={{ commits: commits.filter((c) => c.card !== 'TEST').reverse(), players: shared.players, myId: session.playerId }}
      />
      <TestResults commits={commits} areas={shared.areas} players={shared.players} myId={session.playerId} />
      <div className="screen-spacer" />
      <ReadyForm
        session={session}
        turn={shared.turn}
        ready={ready}
        players={shared.players}
        onChanged={onChanged}
      />
    </GameScreen>
  );
}
