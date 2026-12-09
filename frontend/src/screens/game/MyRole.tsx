// 自分の役職（§4）。本人にだけ見える

import type { PrivateView } from '../../api.ts';
import { ROLE_LABELS } from '../../labels.ts';

export function MyRole({ role }: { role: PrivateView['role'] }) {
  if (role === null) return null;
  return <p>あなたの役職: {ROLE_LABELS[role]}</p>;
}
