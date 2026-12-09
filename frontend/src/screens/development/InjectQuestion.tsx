// 今回の実装にバグを混入するか（§5.7 産業スパイだけに聞く）

import { OptionList } from '../../components/OptionList.tsx';

interface Props {
  selected: boolean | null;
  onSelect: (injectBug: boolean) => void;
}

export function InjectQuestion({ selected, onSelect }: Props) {
  return (
    <OptionList
      options={[
        { key: 'no', label: '混入しない', selected: selected === false },
        { key: 'yes', label: 'バグを混入する', selected: selected === true },
      ]}
      onSelect={(key) => onSelect(key === 'yes')}
    />
  );
}
