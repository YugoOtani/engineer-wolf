// ラベル付きの数の選択。横に並んだ数を自由にスクロールし、止まったときに真ん中に一番近い数を選ぶ。数を押しても選べる。
// 吸着はさせず、選んだあとも位置を合わせ直さない（スラスラ動かせるように）。ゲームのことは知らない

import { useEffect, useRef, useState } from 'react';

/** 1つの数の幅（px）。styles.css の .picker-track の --item と合わせる */
const ITEM_WIDTH = 40;
/** スクロールが止まったとみなすまでの時間（ms） */
const SETTLE_MS = 150;

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function ScrollPicker({ label, value, min, max, onChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const mounted = useRef(false);
  const [centered, setCentered] = useState(value);

  useEffect(() => {
    setCentered(value);
    bringToCenter(track.current, value - min, mounted.current ? 'smooth' : 'instant');
    mounted.current = true;
  }, [value, min]);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  function pickCentered() {
    const index = centeredIndex(track.current, max - min);
    if (index !== null && min + index !== value) onChange(min + index);
  }

  function followScroll() {
    const index = centeredIndex(track.current, max - min);
    if (index !== null) setCentered(min + index);
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(pickCentered, SETTLE_MS);
  }

  return (
    <div className="picker" role="group" aria-label={label}>
      <span className="picker-label">{label}</span>
      <div ref={track} className="picker-track" onScroll={followScroll}>
        {range(min, max).map((n) => (
          <button key={n} type="button" className="picker-item" aria-pressed={n === centered}
            onClick={() => onChange(n)}>{n}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * index 番目の数を真ん中に持ってくる。左右に数の半分の幅を残した余白があるので、scrollLeft は index × 幅になる。
 * すでに真ん中に一番近い数なら動かさない（スクロールで選んだ位置を合わせ直さない）
 */
function bringToCenter(track: HTMLDivElement | null, index: number, behavior: ScrollBehavior) {
  if (track === null || centeredIndex(track, Infinity) === index) return;
  track.scrollTo({ left: index * ITEM_WIDTH, behavior });
}

function centeredIndex(track: HTMLDivElement | null, lastIndex: number): number | null {
  if (track === null) return null;
  return Math.min(Math.max(Math.round(track.scrollLeft / ITEM_WIDTH), 0), lastIndex);
}

function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}
