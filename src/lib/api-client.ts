/**
 * Client-side API wrapper.
 *
 * All requests are relative (same-origin) so the Next.js frontend talks
 * to the API routes under /api/* without CORS concerns. Auth is carried
 * by the httpOnly session cookie set by /api/auth/login.
 *
 * CSRF: State-changing requests (POST/PATCH/PUT/DELETE) automatically
 * include the X-CSRF-Token header from the noctra_csrf cookie. The token
 * is fetched lazily from /api/auth/csrf on first need.
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
  }
}

let _csrfToken: string | null = null;
const STATE_CHANGING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

async function getCsrfToken(): Promise<string> {
  if (_csrfToken) return _csrfToken;
  try {
    // Try reading from cookie first (set by the server on any GET).
    const match = document.cookie.match(/noctra_csrf=([^;]+)/);
    if (match) {
      const captured = match[1];
      _csrfToken = captured ? captured : "";
      return _csrfToken;
    }
  } catch {}
  // Fetch from the CSRF endpoint.
  try {
    const resp = await fetch("/api/auth/csrf");
    const data = await resp.json();
    const token = typeof data.token === "string" ? data.token : "";
    _csrfToken = token;
    return token;
  } catch {
    return "";
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  // Attach CSRF token for state-changing requests.
  if (STATE_CHANGING.has(method)) {
    const token = await getCsrfToken();
    if (token) headers["X-CSRF-Token"] = token;
  }

  const opts: RequestInit = {
    method,
    headers,
    credentials: "same-origin",
  };
  if (body !== undefined) opts.body = JSON.stringify(body);

  let resp: Response;
  try {
    resp = await fetch(path, opts);
  } catch {
    throw new ApiError(0, "Network error — please check your connection.");
  }

  // If CSRF rejected, refresh token and retry once.
  if (resp.status === 403 && STATE_CHANGING.has(method)) {
    _csrfToken = null;
    const token = await getCsrfToken();
    if (token) {
      headers["X-CSRF-Token"] = token;
      opts.headers = headers;
      resp = await fetch(path, opts);
    }
  }

  if (resp.status === 204) return null as T;

  const text = await resp.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!resp.ok) {
    let msg = typeof data === "string" ? data : "Request failed";
    if (data && typeof data === "object" && "detail" in data) {
      const detail = (data as { detail?: unknown }).detail;
      if (typeof detail === "string") msg = detail;
    }
    throw new ApiError(resp.status, msg, data);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
  del: <T>(path: string) => request<T>("DELETE", path),
};
