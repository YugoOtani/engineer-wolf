// 本人宛ての通知（監視結果など）。古い順に並べる。何もなければ出さない

import type { PrivateView } from '../../api.ts';

export function Notices({ notices }: { notices: PrivateView['notices'] }) {
  if (notices.length === 0) return null;
  return (
    <ul>
      {notices.map((n, i) => (
        // 通知は増えるだけで並びが変わらないので、添字を key にしてよい
        <li key={i}>{n.message}</li>
      ))}
    </ul>
  );
}
