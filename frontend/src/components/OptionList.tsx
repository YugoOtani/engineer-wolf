// 番号付きの選択肢。選んでいるものにカーソル（❯）を付ける。ゲームのことは知らない

export interface Option<K extends string> {
  key: K;
  label: string;
  description?: string;
  selected?: boolean;
  disabled?: boolean;
}

interface Props<K extends string> {
  options: readonly Option<K>[];
  onSelect: (key: K) => void;
}

export function OptionList<K extends string>({ options, onSelect }: Props<K>) {
  return (
    <div className="options">
      {options.map((o, i) => (
        <button
          key={o.key}
          type="button"
          className="option"
          aria-pressed={o.selected ?? false}
          disabled={o.disabled}
          onClick={() => onSelect(o.key)}
        >
          <span className="option-cursor" aria-hidden="true">
            {o.selected ? '❯' : ''}
          </span>
          <span className="option-body">
            <span className="option-label">
              {i + 1}. {o.label}
            </span>
            {o.description !== undefined && <span className="option-desc">{o.description}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
