// 開発フェーズ（§9 Phase 4）。進捗とコミット履歴を見ながら、下の質問に答えてカードを1枚出す。
// 選んでいる途中の行動（下書き）はここで持ち、出し先に出したあとの進捗の見込みをブランチに重ねる。
// 全員が出すとサーバーが CI/CD を処理し、振り返り（Retro）に進む

import { useState } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { isImplementation } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { Branches } from '../game/Branches.tsx';
import { CommitGraph } from '../game/CommitGraph.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import { ActionForm } from './ActionForm.tsx';
import { EMPTY_DRAFT, type Draft } from './draft.ts';
import { HandControls } from './HandControls.tsx';
import { MySubmission } from './MySubmission.tsx';
import { previewRows } from './previewRows.ts';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  onLeave: () => void;
}

export function Development({ session, shared, me, onChanged, onLeave }: Props) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formVersion, setFormVersion] = useState(0);
  const submittedCount = shared.players.filter((p) => p.submitted).length;
  const reviewable = shared.commits.filter((commit) => isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED').reverse();
  const selection = me.submission ? { ...EMPTY_DRAFT, ...me.submission } : draft;

  return (
    <GameScreen
      shared={shared}
      me={me}
      session={session}
      onChanged={onChanged}
      phaseLabel="開発"
      status={
        <>
          提出 <b>{submittedCount}/{shared.players.length}</b>
        </>
      }
      onLeave={onLeave}
    >
      <Branches rows={previewRows(shared.areas, selection, me)} />
      {shared.commits.length > 0 && (
        <Panel title="コミット履歴">
          <CommitGraph
            commits={[...shared.commits].reverse()}
            areas={shared.areas}
            players={shared.players}
            myId={session.playerId}
          />
        </Panel>
      )}
      <div className="screen-spacer" />
      {me.submission === null && !me.passed && <HandControls session={session} turn={shared.turn} me={me} onChanged={onChanged}
        onExchange={() => { setDraft(EMPTY_DRAFT); setFormVersion((version) => version + 1); }} />}
      {me.passed ? <Panel title="パスしました"><p>全員の提出を待っています。</p></Panel> : me.submission === null ? (
        <ActionForm
          key={formVersion}
          session={session}
          hand={me.hand}
          areas={shared.areas}
          commits={reviewable}
          turn={shared.turn}
          isSpy={me.role === 'SPY'}
          draft={draft}
          onDraftChange={setDraft}
          onSubmitted={onChanged}
        />
      ) : (
        <MySubmission submission={me.submission} players={shared.players} />
      )}
    </GameScreen>
  );
}
