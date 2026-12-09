// 最初の画面に戻るボタン。参加者からは外れない（始まったあとや、ゲームが見つからないときに使う。「戻る」ボタンでまた入れる）

export function LeaveButton({ onLeave, primary = false }: { onLeave: () => void; primary?: boolean }) {
  return (
    <button type="button" className={primary ? 'button-primary' : 'button-quiet'} onClick={onLeave}>
      最初の画面に戻る
    </button>
  );
}
