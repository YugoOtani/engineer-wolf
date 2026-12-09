// カードを出す開発領域を選ぶ。出したあとの進捗の見込みは、上のブランチに重ねて出す

import type { SharedView } from '../../api.ts';
import { OptionList } from '../../components/OptionList.tsx';
import { AREA_LABELS } from '../../labels.ts';

type Area = SharedView['areas'][number]['area'];

interface Props {
  areas: SharedView['areas'];
  selected: Area | null;
  onSelect: (area: Area) => void;
}

export function AreaQuestion({ areas, selected, onSelect }: Props) {
  return (
    <OptionList
      options={areas.map((a) => ({ key: a.area, label: AREA_LABELS[a.area], selected: a.area === selected }))}
      onSelect={onSelect}
    />
  );
}
