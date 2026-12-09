// 手札からカードを1枚選び、作業する開発領域を決めて出す（§9 Phase 4）。
// 産業スパイには、意図的にバグを入れるかの選択も出す（§5.7）。出したら onSubmitted を呼び、状態を取り直してもらう

import { useState, type FormEvent } from 'react';

import { api, authHeaders, type PrivateView, type SharedView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import type { Session } from '../../session.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

type Area = SharedView['areas'][number]['area'];
type CardKind = PrivateView['hand'][number];

interface Props {
  session: Session;
  hand: PrivateView['hand'];
  areas: SharedView['areas'];
  isSpy: boolean;
  onSubmitted: () => void;
}

export function ActionForm({ session, hand, areas, isSpy, onSubmitted }: Props) {
  const [card, setCard] = useState<CardKind | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [injectBug, setInjectBug] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (card === null || area === null) return;
    const res = await api.games[':gameId'].actions.$post({
      param: { gameId: session.gameId },
      header: authHeaders(session),
      json: { card, area, injectBug },
    });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    onSubmitted();
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend>手札</legend>
        {countByKind(hand).map(([kind, count]) => (
          <label key={kind}>
            <input type="radio" name="card" checked={card === kind} onChange={() => setCard(kind)} />
            {CARD_LABELS[kind]} ×{count}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>作業する開発領域</legend>
        {areas.map((a) => (
          <label key={a.area}>
            <input type="radio" name="area" checked={area === a.area} onChange={() => setArea(a.area)} />
            {AREA_LABELS[a.area]}
          </label>
        ))}
      </fieldset>
      {isSpy && (
        <label>
          <input type="checkbox" checked={injectBug} onChange={(e) => setInjectBug(e.target.checked)} />
          意図的にバグを入れる
        </label>
      )}
      <button type="submit" disabled={card === null || area === null}>
        このカードを出す
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}

/** 手札を種類ごとにまとめ、枚数を数える。同じ種類のカードは区別しないので、1つの選択肢にする */
function countByKind(hand: readonly CardKind[]): [CardKind, number][] {
  const counts = new Map<CardKind, number>();
  for (const kind of hand) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return [...counts];
}
