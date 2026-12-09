// 失敗するかもしれない処理の戻り値。例外は投げず、成功か失敗かを値で返す。
// 呼ぶ側は result.ok を見てから value か error を使う（TypeScript が型を絞り込む）。

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

/** error は画面にそのまま出せる日本語で書く */
export function err<T = never>(error: string): Result<T> {
  return { ok: false, error };
}
