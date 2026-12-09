// サーバーの API を呼ぶ小さな関数。型は src/shared/api.ts と共有している。

import type { ErrorResponse } from '../src/shared/api.ts';

/** サーバーがエラーを返したとき。message はそのまま画面に出してよい文言 */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * JSON の API を呼ぶ。
 * token を渡すと Authorization: Bearer <token> を付ける。
 */
export async function callApi<T>(method: 'GET' | 'POST', path: string, token?: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await res.json();

  if (!res.ok) {
    throw new ApiError(res.status, (data as ErrorResponse).error ?? `HTTP ${res.status}`);
  }
  return data as T;
}
