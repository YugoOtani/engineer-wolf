import { useState } from 'react';
import type { PrivateView, SharedView } from '../../api.ts';
import { commitHash, commitMessage } from '../../commitText.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { AREA_LABELS, CARD_LABELS, isImplementation } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

interface Props {
  shared: SharedView;
  me: PrivateView;
  session: Session;
  onChanged: () => void;
}

export function CrackForm({ shared, me, session, onChanged }: Props) {
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const target = shared.players.find((player) => player.id === me.managementTarget);
  const original = me.crackTarget?.submission;
  const hand = me.crackTarget?.hand ?? [];
  const saved = me.crack?.kind === 'CHANGE_CARD' ? me.crack : undefined;
  const initial = saved?.action ?? original;
  const [slot, setSlot] = useState(saved?.slot ?? Math.max(0, hand.findIndex((card) => card === original?.card)));
  const [area, setArea] = useState(initial && initial.card !== 'REVIEW' ? initial.area : 'FRONTEND');
  const [commitId, setCommitId] = useState(initial?.card === 'REVIEW' ? initial.commitId : 0);
  const [injectBug, setInjectBug] = useState(initial?.injectBug ?? false);
  if (!target) return null;
  if (!me.crackTarget) return <p>{target.name}の開発内容を確認できません。</p>;

  const card = hand[slot];
  const implementing = isImplementation(card);
  const reviewable = shared.commits.filter((commit) => commit.sprint < shared.sprint
    && isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED');
  const validTarget = card === 'REVIEW' ? reviewable.some((commit) => commit.id === commitId)
    : shared.areas.some((item) => item.area === area && (!implementing || item.done < item.required));

  function save() {
    if (!original || !card || !validTarget || pending) return;
    const action = card === 'REVIEW' ? { card, commitId, injectBug: false } as const
      : card === 'TEST' ? { card, area, injectBug: false } as const
        : { card, area, injectBug: implementing && injectBug } as const;
    void send({ kind: 'CRACK', operation: { kind: 'CHANGE_CARD', slot, action } });
  }

  return (
    <form className="phase-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <p>対象：{target.name}</p>
      <p>手札：{hand.map((item) => CARD_LABELS[item]).join('、')}</p>
      <p>提出内容：{original ? describeAction(original) : 'カードの提出なし'}</p>
      {original && <>
        <label>乗っ取り後のカード
          <select value={slot} onChange={(event) => setSlot(Number(event.target.value))}>
            {hand.map((item, index) => <option key={index} value={index}>{index + 1}. {CARD_LABELS[item]}</option>)}
          </select>
        </label>
        {card === 'REVIEW' ? <label>レビューするコミット
          <select value={commitId} onChange={(event) => setCommitId(Number(event.target.value))}>
            <option value={0}>コミットを選択してください</option>
            {reviewable.map((commit) => <option key={commit.id} value={commit.id}>{commitHash(commit.id)} {commitMessage(commit)}</option>)}
          </select>
        </label> : <label>作業領域
          <select value={area} onChange={(event) => setArea(event.target.value as typeof area)}>
            {shared.areas.map((item) => <option key={item.area} value={item.area}
              disabled={implementing && item.done >= item.required}>{AREA_LABELS[item.area]}</option>)}
          </select>
        </label>}
        {implementing && <label>
          <input type="checkbox" checked={injectBug} onChange={(event) => setInjectBug(event.target.checked)} />
          意図的にバグを混入する
        </label>}
        <button className="button-secondary" disabled={pending || !card || !validTarget}>乗っ取る内容を保存</button>
        {saved?.action && <p>保存済み：{describeAction(saved.action)}</p>}
        <ErrorMessage message={error} />
      </>}
    </form>
  );
}

function describeAction(action: NonNullable<PrivateView['submission']>): string {
  const card = CARD_LABELS[action.card];
  if (action.card === 'REVIEW') return `${card} ／ ${commitHash(action.commitId)}`;
  const area = AREA_LABELS[action.area];
  if (action.card === 'TEST') return `${card} ／ ${area}`;
  return `${card} ／ ${area}${action.injectBug ? ' ／ 意図的なバグ混入あり' : ''}`;
}
