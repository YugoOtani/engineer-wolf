// ゲームの状態を取り直すボタン。
// 段階4で SSE を入れたら、変わったときに自動で取り直すので消す

export function ReloadButton({ onReload }: { onReload: () => void }) {
  return (
    <button type="button" onClick={onReload}>
      最新の状態にする
    </button>
  );
}
