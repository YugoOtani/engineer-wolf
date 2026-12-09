// SSE（text/event-stream）の本文を読む。
// ブラウザの EventSource を使わないのは、ヘッダー（X-Player-Id、X-Player-Token）を付けられないため。
// token を URL に入れると中継のログなどに残るので、ほかの API と同じくヘッダーで送り、本文はここで読む。

/**
 * 本文を読み、イベントが1つ届くたびに onEvent を呼ぶ。
 * サーバーは「変わった」としか送らないので、イベントの名前や中身は見ない。
 * 読み終わったとき（サーバーが閉じた、通信が切れた、中断した）に返る。例外は投げない。
 */
export async function readEvents(body: ReadableStream<Uint8Array>, onEvent: () => void): Promise<void> {
  let rest = '';
  for await (const text of readText(body)) {
    const split = splitBlocks(rest + text);
    rest = split.rest;
    for (const block of split.blocks) {
      if (isEvent(block)) onEvent();
    }
  }
}

/** 本文を、届いた分ずつ文字列にして返す。通信が切れた、または中断したら、そこで終わる（呼ぶ側がつなぎ直すかを決める） */
async function* readText(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      yield decoder.decode(value, { stream: true });
    }
  } catch {
    // 通信が切れた、または中断した
  }
}

/** 空行で区切られたまとまりに分ける。最後のまとまりはまだ途中かもしれないので、rest として次に回す */
function splitBlocks(text: string): { blocks: string[]; rest: string } {
  const blocks = text.split(/\r\n\r\n|\n\n|\r\r/);
  const rest = blocks.pop() ?? '';
  return { blocks, rest };
}

/** イベントのまとまりか。`:` で始まる行（接続を保つためのコメント）だけのまとまりは、イベントとして数えない */
function isEvent(block: string): boolean {
  return block.split(/\r\n|\n|\r/).some((line) => line !== '' && !line.startsWith(':'));
}
