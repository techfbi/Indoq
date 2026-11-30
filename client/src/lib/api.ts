/*
  Typed API client for the Indoq Node backend.
  All requests to the backend go through these functions. we never call the backend directly from components.
*/

import type { Document } from "@/types/document";
import type { Citation, Conversation, Message } from "@/types/conversation";
import type { UsageLimits } from "@/types/limits";
import type { EmailStatus } from "@/lib/authMessages";

/*
  Result of the email sign in method lookup. "limited" carries the rate
  limit message to show. "unavailable" means fall back to the generic
  wording, a failed lookup must never block signing in.
*/
export type EmailStatusResult =
  | { kind: "ok"; status: EmailStatus }
  | { kind: "limited"; message: string }
  | { kind: "unavailable" };

const lookupEmailStatus = async (email: string): Promise<EmailStatusResult> => {
  try {
    const res = await fetch(`${getBaseUrl()}/api/auth/email-status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      return {
        kind: "limited",
        message:
          (body as { error?: { message?: string } }).error?.message ??
          "Too many attempts. Please wait a few minutes and try again.",
      };
    }
    if (!res.ok) return { kind: "unavailable" };
    return { kind: "ok", status: (await res.json()) as EmailStatus };
  } catch {
    return { kind: "unavailable" };
  }
};

const getBaseUrl = () =>
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/*
  Retrieves the current session token from Supabase.
  Imported lazily to avoid circular dependency with supabaseClient.
*/
const getAuthHeader = async (): Promise<Record<string, string>> => {
  const { supabase } = await import("./supabaseClient");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
};

const isLocalhost = (host: string) => /^(localhost|127.0.0.1)(:|$)/.test(host);

/*
  The browser gives only "Load failed" (Safari) or "Failed to fetch" when
  a request gets no answer: server down, blocked by CORS, or the site
  built with the wrong API address. Say something useful instead, and
  name the most common deploy mistake outright.
*/
export const unreachableMessage = (
  apiBase: string = getBaseUrl(),
  pageHost: string = typeof window === "undefined" ? "" : window.location.host
): string => {
  const apiHost = (() => {
    try {
      return new URL(apiBase).host;
    } catch {
      return "";
    }
  })();

  if (isLocalhost(apiHost) && pageHost && !isLocalhost(pageHost)) {
    return "This site cannot reach its server because it was built to use one on localhost. Set NEXT_PUBLIC_API_URL to the API address and redeploy.";
  }
  return "Could not reach the Indoq server. Check your connection and try again in a moment.";
};

// fetch that turns a request with no answer into the message above
const fetchApi = async (url: string, init: RequestInit): Promise<Response> => {
  try {
    return await fetch(url, init);
  } catch (err) {
    console.warn("API request got no answer", { url, error: String(err) });
    throw new Error(unreachableMessage());
  }
};

/*
  Base fetch wrapper. Adds auth header, handles JSON parsing,
  and throws a typed error on non-2xx responses.
*/
const request = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const authHeader = await getAuthHeader();

  const res = await fetchApi(`${getBaseUrl()}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      (body as { error?: { message?: string } }).error?.message ??
      "Request failed";
    throw new Error(message);
  }

  // Deletes answer 204 with no body, and parsing an empty body throws
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
};

/*
  Multipart upload — does not set Content-Type so the browser
  sets it automatically with the correct boundary for FormData.
*/
const upload = async <T>(path: string, formData: FormData): Promise<T> => {
  const authHeader = await getAuthHeader();

  const res = await fetchApi(`${getBaseUrl()}${path}`, {
    method: "POST",
    headers: authHeader,
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      (body as { error?: { message?: string } }).error?.message ??
      "Upload failed";
    throw new Error(message);
  }

  return res.json() as Promise<T>;
};

/*
  SSE streaming for AI query responses.
  Returns an EventSource-style async iterator that the
  useStreamingQuery hook consumes token by token.
*/
export const streamQuery = async (
  workspaceId: string,
  body: {
    question: string;
    conversationId?: string;
    documentId?: string;
  },
  onToken: (token: string) => void,
  onDone: (conversationId: string, citations: Citation[]) => void,
  onError: (message: string) => void
): Promise<void> => {
  const authHeader = await getAuthHeader();

  const res = await fetchApi(
    `${getBaseUrl()}/api/workspaces/${workspaceId}/query`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    onError(
      (err as { error?: { message?: string } }).error?.message ?? "Query failed"
    );
    return;
  }

  /*
    Read the SSE stream line by line.
    Each line starting with "data: " is a JSON event from the server.
  */
  const reader = res.body?.getReader();
  if (!reader) {
    onError("Stream unavailable");
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let ended = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");

    /*
      Keep the last incomplete line in the buffer.
      SSE lines end with \n\n but we may receive partial chunks.
    */
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;

      try {
        const event = JSON.parse(line.slice(6)) as {
          type: string;
          token?: string;
          conversationId?: string;
          citations?: Citation[];
          message?: string;
        };

        if (event.type === "token" && event.token) {
          onToken(event.token);
        } else if (event.type === "done") {
          ended = true;
          onDone(event.conversationId ?? "", event.citations ?? []);
        } else if (event.type === "error") {
          ended = true;
          onError(event.message ?? "Stream error");
        }
      } catch {
        /*
          Malformed JSON in an SSE line should not crash the stream.
          Skip and continue reading.
        */
      }
    }
  }

  // Without this a dropped connection would look like endless writing
  if (!ended) onError("The connection closed before the answer finished");
};

/*
  Typed API methods — one function per backend endpoint.
  Return types are inlined for now and can be moved to
  src/types/ as they grow.
*/
export const api = {
  workspaces: {
    list: () => request<{ workspaces: unknown[] }>("/api/workspaces"),
    get: (id: string) =>
      request<{ workspace: unknown }>(`/api/workspaces/${id}`),
    create: (body: { name: string; description?: string }) =>
      request<{ workspace: unknown }>("/api/workspaces", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (id: string, body: { name?: string; description?: string | null }) =>
      request<{ workspace: unknown }>(`/api/workspaces/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    delete: (id: string) =>
      request<void>(`/api/workspaces/${id}`, { method: "DELETE" }),
  },

  documents: {
    list: (workspaceId: string) =>
      request<{ documents: Document[] }>(
        `/api/workspaces/${workspaceId}/documents`
      ),
    get: (workspaceId: string, documentId: string) =>
      request<{ document: Document }>(
        `/api/workspaces/${workspaceId}/documents/${documentId}`
      ),
    getFileUrl: (workspaceId: string, documentId: string) =>
      request<{ url: string }>(
        `/api/workspaces/${workspaceId}/documents/${documentId}/file`
      ),
    upload: (workspaceId: string, formData: FormData) =>
      upload<{ document: Document }>(
        `/api/workspaces/${workspaceId}/documents`,
        formData
      ),
    retry: (workspaceId: string, documentId: string) =>
      request<{ document: Document }>(
        `/api/workspaces/${workspaceId}/documents/${documentId}/retry`,
        { method: "POST" }
      ),
    delete: (workspaceId: string, documentId: string) =>
      request<void>(
        `/api/workspaces/${workspaceId}/documents/${documentId}`,
        { method: "DELETE" }
      ),
  },

  auth: {
    emailStatus: lookupEmailStatus,
  },

  limits: {
    get: () => request<UsageLimits>("/api/limits"),
  },

  conversations: {
    list: (workspaceId: string) =>
      request<{ conversations: Conversation[] }>(
        `/api/workspaces/${workspaceId}/conversations`
      ),
    get: (conversationId: string) =>
      request<{ conversation: Conversation }>(
        `/api/conversations/${conversationId}`
      ),
    getMessages: (conversationId: string) =>
      request<{ messages: Message[] }>(
        `/api/conversations/${conversationId}/messages`
      ),
    delete: (conversationId: string) =>
      request<void>(`/api/conversations/${conversationId}`, {
        method: "DELETE",
      }),
  },
};