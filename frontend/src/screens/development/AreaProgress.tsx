// 開発領域ごとの進捗と必要工数（§3）。全員に同じものが見える

import type { SharedView } from '../../api.ts';
import { AREA_LABELS } from '../../labels.ts';

export function AreaProgress({ areas }: { areas: SharedView['areas'] }) {
  return (
    <ul>
      {areas.map((a) => (
        <li key={a.area}>
          {AREA_LABELS[a.area]}: {a.done} / {a.required}
        </li>
      ))}
    </ul>
  );
}
