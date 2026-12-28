import type { FileInfo } from "./types";

const configuredApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const apiBase = configuredApiBase.replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${apiBase}${path}`;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  token?: string;
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

function responseError(payload: unknown, status: number): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    for (const key of ["error", "message", "detail"]) {
      if (typeof record[key] === "string" && record[key]) return record[key] as string;
    }
  }
  return `Request failed (${status})`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (options.token) headers.set("X-UI-Token", options.token);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(apiUrl(path), {
    method: options.method ?? (options.body === undefined ? "GET" : "POST"),
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: "include",
    signal: options.signal,
  });

  const raw = await response.text();
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = raw;
    }
  }

  if (!response.ok) {
    throw new ApiError(responseError(payload, response.status), response.status);
  }
  return payload as T;
}

/** What is inside a text file. Of a PDF only the headers are read, to know that it is there; the browser shows it by itself. */
export async function readFile({ url, type }: FileInfo, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, { credentials: "include", signal });
  if (response.status === 404) throw new ApiError("This file is no longer there.", 404);
  if (!response.ok) throw new ApiError(responseError(await response.json().catch(() => null), response.status), response.status);
  if (type !== "pdf") return response.text();
  await response.body?.cancel();
  return "";
}

export function isAuthError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function isMissing(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) {
    return "Cannot reach the desktop bridge. Check that it is running and reachable.";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
