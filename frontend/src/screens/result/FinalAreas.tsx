// 開発領域ごとの最終的な進捗と残存バグ数（§12）

import type { SharedView } from '../../api.ts';
import { AREA_LABELS } from '../../labels.ts';

interface Props {
  areas: SharedView['areas'];
  result: NonNullable<SharedView['result']>;
}

export function FinalAreas({ areas, result }: Props) {
  const bugs = new Map(result.areas.map((a) => [a.area, a.bugs]));
  return (
    <ul>
      {areas.map((a) => (
        <li key={a.area}>
          {AREA_LABELS[a.area]}: {a.done} / {a.required}・残存バグ {bugs.get(a.area) ?? 0}件
        </li>
      ))}
    </ul>
  );
}
