// 本人宛ての通知（監視結果など）。スプリントごとに分け、新しいスプリントを上にする。何もなければ出さない

import type { PrivateView } from '../../api.ts';

type Notice = PrivateView['notices'][number];

export function Notices({ notices }: { notices: PrivateView['notices'] }) {
  const groups = groupBySprint(notices);
  if (groups.length === 0) return null;
  return (
    <article className="card">
      <h2 className="card-head">通知</h2>
      <div className="card-body notice-groups">
        {groups.map(([sprint, list]) => <NoticeGroup key={sprint} sprint={sprint} notices={list} />)}
      </div>
    </article>
  );
}

function NoticeGroup({ sprint, notices }: { sprint: number; notices: Notice[] }) {
  return (
    <section className="notice-group">
      <h3 className="notice-sprint">{sprint === 0 ? 'ゲーム開始時' : `Sprint ${sprint}`}</h3>
      <ul className="notice-list">
        {notices.map((notice, i) => (
          // 通知は増えるだけで並びが変わらないので、添字を key にしてよい
          <li key={i} className="notice">
            <span className="notice-message">{notice.message}</span>
            {notice.details && (
              <ul className="notice-details">
                {notice.details.map((detail) => <li key={detail}>{detail}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** スプリントごとにまとめ、新しいスプリントを先にする */
function groupBySprint(notices: readonly Notice[]): [number, Notice[]][] {
  const groups = new Map<number, Notice[]>();
  for (const notice of notices) groups.set(notice.sprint, [...(groups.get(notice.sprint) ?? []), notice]);
  return [...groups].sort(([a], [b]) => b - a);
}
