// 答えの一覧（名前と値を並べる）。まだ答えていないもの（value が null）は「未回答」と出す。ゲームのことは知らない

export interface ReviewItem {
  name: string;
  value: string | null;
}

export function ReviewList({ items }: { items: readonly ReviewItem[] }) {
  return (
    <dl className="review">
      {items.map((item) => (
        <div key={item.name}>
          <dt>{item.name}</dt>
          <dd className={item.value === null ? 'is-missing' : undefined}>{item.value ?? '未回答'}</dd>
        </div>
      ))}
    </dl>
  );
}
