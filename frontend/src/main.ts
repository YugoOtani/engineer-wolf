// POST /api/games を呼んで結果を表示するだけ。

import type { CreateGameRequest, CreateGameResponse } from '../../shared/api.ts';

const button = document.querySelector<HTMLButtonElement>('#create')!;
const output = document.querySelector<HTMLElement>('#output')!;

button.addEventListener('click', async () => {
  const body: CreateGameRequest = { name: 'host' };
  const res = await fetch('/api/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as CreateGameResponse;
  output.textContent = JSON.stringify(data);
});
