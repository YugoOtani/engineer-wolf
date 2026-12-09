// ラベル付きの1行入力。ゲームのことは知らない

import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function TextField({ label, value, onChange, ...inputProps }: Props) {
  return (
    <label className="text-field">
      {label}
      <input {...inputProps} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
