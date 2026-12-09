// 画面の下に固定する操作パネル。高さは決まっていて、中身（children）が収まらなければパネルの中でスクロールする。
// header はスクロールさせずに上に残す（質問の見出しの並びなど）。ゲームのことは知らない

import type { ReactNode } from 'react';

interface Props {
  label: string;
  header?: ReactNode;
  /** 済ませたあとの表示（余白を広めにする） */
  done?: boolean;
  children: ReactNode;
}

export function Dock({ label, header, done = false, children }: Props) {
  return (
    <section className={done ? 'dock dock-done' : 'dock'} aria-label={label}>
      {header}
      <div className="dock-body">{children}</div>
    </section>
  );
}
