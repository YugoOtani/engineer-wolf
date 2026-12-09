// ゲームを抜けて最初の画面に戻るボタン

export function LeaveButton({ onLeave }: { onLeave: () => void }) {
  return (
    <button type="button" onClick={onLeave}>
      最初の画面に戻る
    </button>
  );
}
