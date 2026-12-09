// 乱数の型。0 以上 1 未満の数を返す（Math.random と同じ）。
// 役職の割り当て、カードの抽選、バグの発生に使う。本物は Math.random、テストでは固定の値を返すものに差し替える。

export type Random = () => number;
