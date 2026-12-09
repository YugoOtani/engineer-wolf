// 枠で囲んだまとまり。見出し（title）と、右上の補足（aside）を置ける。どちらもなければ見出しの行を出さない。ゲームのことは知らない

import type { ReactNode } from 'react';

interface Props {
  title?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, aside, className, children }: Props) {
  return (
    <section className={className === undefined ? 'panel' : `panel ${className}`}>
      {(title !== undefined || aside !== undefined) && (
        <div className="panel-head">
          {title !== undefined && <h2>{title}</h2>}
          {aside !== undefined && <span className="panel-aside">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}
