/**
 * API Configuration
 * Centralized API URL management for connecting to the backend server.
 *
 * Auth is JWT based: the token is kept in localStorage and sent as
 * `Authorization: Bearer <token>` (no cookies, so cross-domain just works).
 *
 * Backend URL: VITE_API_URL if set, otherwise localhost:3000/api on localhost
 * and same-origin /api in production (Vercel serverless function).
 */

// Production: the API is served by the same Vercel project under /api (same origin).
const PRODUCTION_API_URL = "/api";
const LOCAL_API_URL = "http://localhost:3000/api";

// Detect if running on localhost or production based on current URL
const isLocalhost = typeof window !== "undefined" && 
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

// Use localhost:3000 for local dev, Render URL for production (Vercel)
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (isLocalhost ? LOCAL_API_URL : PRODUCTION_API_URL);

// ---- JWT token storage (wrapped: storage can be blocked/unavailable) ----
const TOKEN_KEY = "reptitan_token";

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setToken = (token: string) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
};
export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

// Log API URL for debugging
console.log("🔗 API URL configured:", API_URL, isLocalhost ? "(local)" : "(production)");

/**
 * Get the full API endpoint URL
 * @param endpoint - API endpoint path (e.g., "/auth/user")
 * @returns Full URL to the API endpoint
 */
export const getApiUrl = (endpoint: string): string => {
  // Remove leading slash if present to avoid double slashes
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  return `${API_URL}/${cleanEndpoint}`;
};

/**
 * Common API endpoints
 */
export const API_ENDPOINTS = {
  // Auth endpoints
  AUTH: {
    USER: getApiUrl("/auth/user"),
    LOGOUT: getApiUrl("/auth/logout"),
    LOGIN: getApiUrl("/auth/login"),
    REGISTER: getApiUrl("/auth/register"),
  },
  // AI chat (Gemini proxied through the backend)
  AI: {
    CHAT: getApiUrl("/ai/chat"),
  },
  // Goals endpoints
  GOALS: {
    GET: (userId: number) => getApiUrl(`/goals/${userId}`),
    SAVE: getApiUrl("/goals/save"),
    DELETE: (userId: number) => getApiUrl(`/goals/${userId}`),
    EXERCISE: {
      SAVE: getApiUrl("/goals/exercise/save"),
      STATS: (userId: number, days: number = 7) => 
        getApiUrl(`/goals/exercise/${userId}/stats?days=${days}`),
      GET_SESSIONS: (userId: number, limit: number = 5) => 
        getApiUrl(`/goals/exercise/${userId}?limit=${limit}`),
    },
  },
} as const;

/**
 * API fetch wrapper that attaches the JWT as a Bearer token.
 * Always use this for calls to the backend.
 */
export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getToken();
  const { headers, ...rest } = options;
  return fetch(url, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
}

/**
 * API GET request helper
 */
export async function apiGet(url: string): Promise<Response> {
  return apiFetch(url, { method: "GET" });
}

/**
 * API POST request helper
 */
export async function apiPost(url: string, data?: unknown): Promise<Response> {
  return apiFetch(url, {
    method: "POST",
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * API DELETE request helper
 */
export async function apiDelete(url: string): Promise<Response> {
  return apiFetch(url, { method: "DELETE" });
}

