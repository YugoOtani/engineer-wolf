// 自分の役職（§4）。本人にだけ見える

import type { PrivateView } from '../../api.ts';

const ROLE_LABELS = {
  ENGINEER: 'エンジニア',
  SPY: '産業スパイ',
} as const satisfies Record<NonNullable<PrivateView['role']>, string>;

export function MyRole({ role }: { role: PrivateView['role'] }) {
  if (role === null) return null;
  return <p>あなたの役職: {ROLE_LABELS[role]}</p>;
}
