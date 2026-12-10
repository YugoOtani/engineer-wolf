// ブラウザに残す小さな値（どこまで読んだか、など）。フェーズが変わって画面を作り直しても、リロードしても残す。
// 同じブラウザの別タブで別のプレイヤーとして入ることがあるので、key にはプレイヤーIDを含めること

import { useState } from 'react';

export function useStoredValue<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => read(key, initial));

  function store(next: T) {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // 保存できなくても（容量の上限、プライベートモードなど）、このタブの中では値を使い続ける
    }
  }

  return [value, store];
}

function read<T>(key: string, initial: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? initial : (JSON.parse(saved) as T);
  } catch {
    return initial;
  }
}
