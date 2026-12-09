// 失敗するかもしれない処理の戻り値。例外は投げず、成功か失敗かを値で返す。
// 呼ぶ側は result.ok を見てから value か error を使う（TypeScript が型を絞り込む）。
// E を省略すると、エラーは画面にそのまま出せる日本語の文字列。

export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

export function ok<T>(value: T): { ok: true; value: T } {
  return { ok: true, value };
}

/** error が文字列のときは、画面にそのまま出せる日本語で書く */
export function err<E = string>(error: E): { ok: false; error: E } {
  return { ok: false, error };
}
