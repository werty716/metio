export interface ApiUser {
  id: string;
  email: string;
  displayName: string;
  avatarColor: string;
  emailVerified: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface ApiSession {
  id: string;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface ApiChatMember {
  userId: string;
  displayName: string;
  avatarColor: string;
  role: 'owner' | 'admin' | 'member';
  lastSeenAt: string | null;
}

export interface ApiChatMessage {
  id: string;
  chatId: string;
  senderId: string | null;
  kind: 'text' | 'system';
  body: string;
  createdAt: string;
}

export interface ApiChat {
  id: string;
  type: 'direct' | 'group';
  title: string | null;
  createdAt: string;
  ownerId: string | null;
  members: ApiChatMember[];
  lastMessage: ApiChatMessage | null;
  unread: number;
}

export interface AuthResult {
  accessToken: string;
  user: ApiUser;
}

export interface MessageResult {
  message: string;
  devToken?: string;
  devLink?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;
let refreshing: Promise<AuthResult | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

function buildHeaders(init?: RequestInit): Headers {
  const headers = new Headers(init?.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}

async function parseError(response: Response): Promise<never> {
  let message = 'Что-то пошло не так. Попробуйте ещё раз.';
  try {
    const data = (await response.json()) as {
      message?: string | string[];
    };
    if (Array.isArray(data.message)) message = data.message[0] ?? message;
    else if (typeof data.message === 'string') message = data.message;
  } catch {
    // тело не JSON — оставляем общий текст
  }
  throw new ApiError(message, response.status);
}

async function request<T>(
  path: string,
  init?: RequestInit,
  retryOn401 = true,
): Promise<T> {
  let response = await fetch(`/api${path}`, {
    ...init,
    headers: buildHeaders(init),
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401) {
    const restored = await refreshSession();
    if (restored) {
      response = await fetch(`/api${path}`, {
        ...init,
        headers: buildHeaders(init),
        credentials: 'include',
      });
    }
  }

  if (!response.ok) await parseError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/**
 * Восстанавливает сессию по httpOnly-cookie. Возвращает null, если
 * refresh-токена нет или он отозван.
 */
export async function refreshSession(): Promise<AuthResult | null> {
  if (!refreshing) {
    refreshing = (async () => {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) return null;
      const data = (await response.json()) as AuthResult;
      accessToken = data.accessToken;
      return data;
    })()
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export const api = {
  register(input: {
    email: string;
    password: string;
    displayName: string;
    turnstileToken?: string;
  }): Promise<MessageResult> {
    return request(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(input) },
      false,
    );
  },

  verifyEmail(token: string): Promise<{ message: string }> {
    return request(
      '/auth/verify-email',
      { method: 'POST', body: JSON.stringify({ token }) },
      false,
    );
  },

  login(email: string, password: string): Promise<AuthResult> {
    return request(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      false,
    );
  },

  logout(): Promise<void> {
    return request('/auth/logout', { method: 'POST' }, false);
  },

  forgotPassword(email: string): Promise<MessageResult> {
    return request(
      '/auth/password/forgot',
      { method: 'POST', body: JSON.stringify({ email }) },
      false,
    );
  },

  resetPassword(token: string, password: string): Promise<{ message: string }> {
    return request(
      '/auth/password/reset',
      { method: 'POST', body: JSON.stringify({ token, password }) },
      false,
    );
  },

  me(): Promise<ApiUser> {
    return request('/me');
  },

  updateProfile(input: {
    displayName?: string;
    avatarColor?: string;
  }): Promise<ApiUser> {
    return request('/me', { method: 'PATCH', body: JSON.stringify(input) });
  },

  sessions(): Promise<ApiSession[]> {
    return request('/me/sessions');
  },

  revokeSession(sessionId: string): Promise<void> {
    return request(`/me/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  searchUsers(query: string): Promise<ApiUser[]> {
    return request(`/users/search?q=${encodeURIComponent(query)}`);
  },

  chats(): Promise<ApiChat[]> {
    return request('/chats');
  },

  createDirectChat(userId: string): Promise<ApiChat> {
    return request('/chats/direct', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  createGroupChat(title: string, memberIds: string[]): Promise<ApiChat> {
    return request('/chats', {
      method: 'POST',
      body: JSON.stringify({ title, memberIds }),
    });
  },

  messages(chatId: string, after?: number): Promise<ApiChatMessage[]> {
    const suffix = after === undefined ? '' : `?after=${after}`;
    return request(
      `/chats/${encodeURIComponent(chatId)}/messages${suffix}`,
    );
  },

  sendMessage(chatId: string, body: string): Promise<ApiChatMessage> {
    return request(`/chats/${encodeURIComponent(chatId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
  },
};
