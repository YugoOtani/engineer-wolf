// テストを、ほかの人のコミット（そのスプリントの実装・修正）の前と後のどちらで行うか（§9 Phase 5）。テストのときだけ聞く

import { OptionList } from '../../components/OptionList.tsx';
import { TIMING_DESCRIPTIONS, TIMING_LABELS, type TestTiming } from '../../labels.ts';

interface Props {
  selected: TestTiming | null;
  onSelect: (timing: TestTiming) => void;
}

const TIMINGS: readonly TestTiming[] = ['BEFORE', 'AFTER'];

export function TimingQuestion({ selected, onSelect }: Props) {
  return (
    <OptionList
      options={TIMINGS.map((timing) => ({
        key: timing, label: TIMING_LABELS[timing], description: TIMING_DESCRIPTIONS[timing], selected: selected === timing,
      }))}
      onSelect={onSelect}
    />
  );
}
