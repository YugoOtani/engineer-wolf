// 質問の見出しの並び。答えたかどうかを ☐ / ☒ で出し、押すとその質問に戻る。ゲームのことは知らない

export interface QuestionTab<K extends string> {
  key: K;
  label: string;
  /** 答えたか。最後の確認のように答えるものがない見出しは undefined にし、✔ を付ける */
  answered?: boolean;
}

interface Props<K extends string> {
  tabs: readonly QuestionTab<K>[];
  current: K;
  onSelect: (key: K) => void;
}

export function QuestionTabs<K extends string>({ tabs, current, onSelect }: Props<K>) {
  return (
    <nav className="question-tabs" aria-label="質問">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          className={t.answered === false ? 'question-tab' : 'question-tab is-answered'}
          aria-current={t.key === current ? 'step' : undefined}
          onClick={() => onSelect(t.key)}
        >
          <span>
            {mark(t.answered)} {t.label}
          </span>
        </button>
      ))}
    </nav>
  );
}

function mark(answered: boolean | undefined): string {
  if (answered === undefined) return '✔';
  return answered ? '☒' : '☐';
}
