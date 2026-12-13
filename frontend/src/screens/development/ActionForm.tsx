// カードを出すための質問（§9 Phase 4）。アクション → 出し先 →（テストだけ）タイミング →（産業スパイだけ）仕込み → 提出 の順に1つずつ聞く。
// アクションでは、カードのほかに手札の交換とパスも選べる。パスを選んだら、出し先を聞かずに提出へ進む。
// 答えると次の質問へ進み、上の見出しで前の質問に戻れる。出したら onSubmitted を呼び、状態を取り直してもらう

import { useState } from 'react';

import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { QuestionTabs } from '../../components/QuestionTabs.tsx';
import type { Session } from '../../session.ts';
import { isImplementation } from '../../labels.ts';
import { AreaQuestion } from './AreaQuestion.tsx';
import { CardQuestion } from './CardQuestion.tsx';
import { CommitQuestion } from './CommitQuestion.tsx';
import { EMPTY_DRAFT, type Draft } from './draft.ts';
import { ExchangeQuestion } from './ExchangeQuestion.tsx';
import { InjectQuestion } from './InjectQuestion.tsx';
import { questionTabs, type Step } from './questionTabs.ts';
import { SubmitQuestion } from './SubmitQuestion.tsx';
import { TimingQuestion } from './TimingQuestion.tsx';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  session: Session;
  hand: PrivateView['hand'];
  areas: SharedView['areas'];
  commits: SharedView['commits'];
  turn: number;
  isSpy: boolean;
  /** このスプリントでまだ手札を交換していないか */
  canExchange: boolean;
  draft: Draft;
  onDraftChange: (draft: Draft) => void;
  onSubmitted: () => void;
  /** 手札を交換したあとに呼ぶ。手札が変わるので、下書きを捨てて選び直してもらう */
  onExchanged: () => void;
}

export function ActionForm({ session, hand, areas, commits, turn, isSpy, canExchange, draft, onDraftChange, onSubmitted, onExchanged }: Props) {
  const [step, setStep] = useState<Step>('card');
  const [exchanging, setExchanging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passCommand = useGameCommand(session, turn, onSubmitted);
  const tabs = questionTabs(draft, isSpy);

  /** 答えを下書きに入れ、次の質問へ進む */
  function answer(next: Partial<Draft>) {
    const updated = { ...(next.card === undefined ? draft : EMPTY_DRAFT), ...next };
    onDraftChange(updated);
    const nextTabs = questionTabs(updated, isSpy);
    setStep(nextTabs[nextTabs.findIndex((t) => t.key === step) + 1]?.key ?? 'submit');
  }

  function restart() {
    onDraftChange(EMPTY_DRAFT);
    setStep('card');
  }

  async function submit() {
    setError(null);
    if (draft.pass) await passCommand.send({ kind: 'PASS' });
    else await submitCard();
  }

  async function submitCard() {
    const json = actionJson(draft, turn);
    if (json === null) return;
    const res = await api.games[':gameId'].actions.$post({
      param: { gameId: session.gameId },
      header: authHeaders(session),
      json,
    });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    onSubmitted();
  }

  return (
    <Dock label="カードを出す" header={<QuestionTabs tabs={tabs} current={step} onSelect={setStep} />}>
      {step === 'card' && (exchanging
        ? <ExchangeQuestion session={session} turn={turn} hand={hand} onExchanged={onExchanged} onCancel={() => setExchanging(false)} />
        : <CardQuestion hand={hand} selected={draft.slot} passSelected={draft.pass} canExchange={canExchange}
          onSelect={(slot) => answer({ card: hand[slot] ?? null, slot })}
          onExchange={() => setExchanging(true)}
          onPass={() => answer({ card: null, pass: true })} />)}
      {step === 'area' && (draft.card === 'REVIEW'
        ? <CommitQuestion commits={commits} selected={draft.commitId} onSelect={(commitId) => answer({ commitId })} />
        : <AreaQuestion areas={areas} selected={draft.area} onSelect={(area) => answer({ area })} />)}
      {step === 'timing' && <TimingQuestion selected={draft.timing} onSelect={(timing) => answer({ timing })} />}
      {step === 'inject' && <InjectQuestion selected={draft.injectBug} onSelect={(injectBug) => answer({ injectBug })} />}
      {step === 'submit' && <SubmitQuestion draft={draft} isSpy={isSpy} onSubmit={submit} onRestart={restart} />}
      <ErrorMessage message={error ?? passCommand.error} />
    </Dock>
  );
}

/** 下書きから、出すカードの本文を作る。答えていない質問があれば null */
function actionJson({ card, area, commitId, timing, injectBug }: Draft, turn: number) {
  if (card === 'REVIEW') return commitId === null ? null : { card, commitId, injectBug: false, turn };
  if (card === null || area === null) return null;
  if (card === 'TEST') return timing === null ? null : { card, area, timing, injectBug: false, turn };
  return { card, area, injectBug: isImplementation(card) && (injectBug ?? false), turn };
}
