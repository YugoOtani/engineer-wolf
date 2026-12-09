// 最初の画面に戻るボタン。参加者からは外れない（始まったあとや、ゲームが見つからないときに使う。「戻る」ボタンでまた入れる）

export function LeaveButton({ onLeave }: { onLeave: () => void }) {
  return (
    <button type="button" onClick={onLeave}>
      最初の画面に戻る
    </button>
  );
}
