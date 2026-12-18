// 参加用のリンクを共有するボタン。スマホでは共有メニュー（LINE など）を開き、使えなければクリップボードにコピーする。
// どちらも使えないとき（LAN の http で開いたときなど）は、リンクを選んでコピーできるように出す

import { useState } from 'react';

import { makeJoinLink } from '../../joinLink.ts';

type Status = 'idle' | 'copied' | 'manual';

export function ShareJoinLinkButton({ gameId }: { gameId: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const link = makeJoinLink(gameId);

  async function shareLink() {
    setStatus(await share(link, gameId));
  }

  return (
    <div className="share-link">
      <button type="button" className="button-quiet share-link-button" onClick={shareLink}>
        参加用のリンクを共有
      </button>
      {status === 'copied' && <p className="share-link-note" role="status">リンクをコピーしました</p>}
      {status === 'manual' && <ManualCopyField link={link} />}
    </div>
  );
}

/** 共有メニュー、クリップボードの順に試し、どうなったかを返す */
async function share(link: string, gameId: string): Promise<Status> {
  if (await shareWithMenu(link, gameId)) return 'idle';
  if (await copyToClipboard(link)) return 'copied';
  return 'manual';
}

/** 端末の共有メニューを開く。開けたら（途中で閉じても）true */
async function shareWithMenu(link: string, gameId: string): Promise<boolean> {
  if (navigator.share === undefined) return false;
  try {
    await navigator.share({ title: 'エンジニア人狼', text: `ゲームID ${gameId} に参加しよう`, url: link });
    return true;
  } catch (e) {
    // 共有メニューを閉じただけなら、それで終わりにする
    return e instanceof DOMException && e.name === 'AbortError';
  }
}

/** クリップボードにコピーする。できたら true（http で開いたときなどは使えない） */
async function copyToClipboard(link: string): Promise<boolean> {
  if (navigator.clipboard === undefined) return false;
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    return false;
  }
}

/** 自動でコピーできないときに、リンクを選んでコピーしてもらう欄 */
function ManualCopyField({ link }: { link: string }) {
  return (
    <label className="share-link-note">
      このリンクをコピーして送ってください
      <input className="share-link-field" value={link} readOnly onFocus={(e) => e.target.select()} autoFocus />
    </label>
  );
}
