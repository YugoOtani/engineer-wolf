// ラベル付きの数の入力。スマホで押しやすいように、−と＋のボタンで1ずつ変える。ゲームのことは知らない

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function NumberStepper({ label, value, min, max, disabled = false, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" className="stepper-button" aria-label={`${label}を減らす`}
        disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output className="stepper-value" aria-live="polite">{value}</output>
      <button type="button" className="stepper-button" aria-label={`${label}を増やす`}
        disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>＋</button>
    </div>
  );
}
