// カードを出すための質問（§9 Phase 4）。アクション → 出し先 →（産業スパイだけ）仕込み → 提出 の順に1つずつ聞く。
// 答えると次の質問へ進み、上の見出しで前の質問に戻れる。出したら onSubmitted を呼び、状態を取り直してもらう

import { useState } from 'react';

import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import { Dock } from '../../components/Dock.tsx';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { QuestionTabs } from '../../components/QuestionTabs.tsx';
import type { Session } from '../../session.ts';
import { AreaQuestion } from './AreaQuestion.tsx';
import { CardQuestion } from './CardQuestion.tsx';
import type { Draft } from './draft.ts';
import { InjectQuestion } from './InjectQuestion.tsx';
import { questionTabs, type Step } from './questionTabs.ts';
import { SubmitQuestion } from './SubmitQuestion.tsx';

interface Props {
  session: Session;
  hand: PrivateView['hand'];
  areas: SharedView['areas'];
  isSpy: boolean;
  draft: Draft;
  onDraftChange: (draft: Draft) => void;
  onSubmitted: () => void;
}

export function ActionForm({ session, hand, areas, isSpy, draft, onDraftChange, onSubmitted }: Props) {
  const [step, setStep] = useState<Step>('card');
  const [error, setError] = useState<string | null>(null);
  const tabs = questionTabs(draft, isSpy);

  /** 答えを下書きに入れ、次の質問へ進む */
  function answer(next: Partial<Draft>) {
    onDraftChange({ ...draft, ...next });
    setStep(tabs[tabs.findIndex((t) => t.key === step) + 1]?.key ?? 'submit');
  }

  function restart() {
    onDraftChange({ card: null, area: null, injectBug: null });
    setStep('card');
  }

  async function submit() {
    if (draft.card === null || draft.area === null) return;
    const res = await api.games[':gameId'].actions.$post({
      param: { gameId: session.gameId },
      header: authHeaders(session),
      json: { card: draft.card, area: draft.area, injectBug: draft.injectBug ?? false },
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
      {step === 'card' && <CardQuestion hand={hand} selected={draft.card} onSelect={(card) => answer({ card })} />}
      {step === 'area' && (
        <AreaQuestion areas={areas} selected={draft.area} onSelect={(area) => answer({ area })} />
      )}
      {step === 'inject' && <InjectQuestion selected={draft.injectBug} onSelect={(injectBug) => answer({ injectBug })} />}
      {step === 'submit' && <SubmitQuestion draft={draft} isSpy={isSpy} onSubmit={submit} onRestart={restart} />}
      <ErrorMessage message={error} />
    </Dock>
  );
}
