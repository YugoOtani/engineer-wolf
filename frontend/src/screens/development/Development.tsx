// 開発フェーズ（§9 Phase 4）。進捗とブランチごとのコミットを見ながら、下の質問に答えてカードを1枚出す。
// 選んでいる途中の行動（下書き）はここで持ち、出し先に出したあとの進捗の見込みをブランチに重ねる。
// 全員が出すとサーバーが CI/CD を処理し、振り返り（Retro）に進む

import { useState } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { isImplementation } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { Branches } from '../game/Branches.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import { ActionForm } from './ActionForm.tsx';
import { EMPTY_DRAFT, type Draft } from './draft.ts';
import { MySubmission } from './MySubmission.tsx';
import { previewRows } from './previewRows.ts';
import type { Step } from './questionTabs.ts';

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
  const [step, setStep] = useState<Step>('card');
  const reviewable = shared.commits.filter((commit) => commit.sprint < shared.sprint
    && isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED');
  const pickingCommit = step === 'area' && draft.card === 'REVIEW' && me.submission === null && !me.passed;
  const selection = me.submission ? { ...EMPTY_DRAFT, ...me.submission } : draft;

  function selectReviewCommit(commitId: number) {
    setDraft({ ...draft, commitId });
    setStep('submit');
  }

  return (
    <GameScreen
      shared={shared}
      me={me}
      session={session}
      phaseLabel="開発"
      onLeave={onLeave}
    >
      <Branches rows={previewRows(shared.areas, selection, me)}
        commitPicker={pickingCommit ? { ids: new Set(reviewable.map(({ id }) => id)), onSelect: selectReviewCommit } : undefined}
        history={{ commits: shared.commits, players: shared.players, myId: session.playerId, progress: shared.progress }} />
      <div className="screen-spacer" />
      {me.passed ? <Panel title="パスしました"><p>全員の提出を待っています。</p></Panel> : me.submission === null ? (
        <ActionForm
          key={formVersion}
          session={session}
          hand={me.hand}
          areas={shared.areas}
          hasReviewTargets={reviewable.length > 0}
          step={step}
          onStepChange={setStep}
          turn={shared.turn}
          isSpy={me.role === 'SPY'}
          canExchange={!me.exchanged}
          draft={draft}
          onDraftChange={setDraft}
          onSubmitted={onChanged}
          onExchanged={() => { setDraft(EMPTY_DRAFT); setStep('card'); setFormVersion((version) => version + 1); onChanged(); }}
        />
      ) : (
        <MySubmission submission={me.submission} players={shared.players} />
      )}
    </GameScreen>
  );
}
