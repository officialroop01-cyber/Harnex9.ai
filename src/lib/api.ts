import type {
  AttachmentMeta,
  ChatMode,
  CitationSource,
  ConversationRecord,
  MemoryCategory,
  MemoryRecord,
  MessageRecord,
  OwnerProfileDirectoryResponse,
  UserAccountRecord,
  WorkspaceRecord,
} from '../types/novyx';

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

async function apiFetch<T>(
  url: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const resp = await fetch(url, {
    ...options,
    headers,
  });
  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export interface ProfileSessionResponse {
  token: string;
  account: UserAccountRecord;
  workspaces: WorkspaceRecord[];
  memories: MemoryRecord[];
  conversations: ConversationRecord[];
}

export async function createProfileSession(params: {
  displayName: string;
  email: string;
  profileBio?: string;
  preferredLanguage?: string;
}): Promise<ProfileSessionResponse> {
  return apiFetch<ProfileSessionResponse>('/api/auth/profile-session', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function saveProfileApi(
  token: string,
  params: { displayName: string; email: string; profileBio: string }
): Promise<{ token: string; account: UserAccountRecord }> {
  return apiFetch<{ token: string; account: UserAccountRecord }>('/api/profile', {
    method: 'PATCH',
    token,
    body: JSON.stringify(params),
  });
}

export async function updateSettingsApi(
  token: string,
  updates: Partial<
    Pick<
      UserAccountRecord,
      | 'themePreference'
      | 'defaultMode'
      | 'memoryEnabled'
      | 'webSearchDefault'
      | 'preferredLanguage'
      | 'autoSpeak'
      | 'talkStyle'
      | 'familyCharacter'
      | 'liveVoice'
      | 'planTier'
      | 'billingCycle'
    >
  >
): Promise<UserAccountRecord> {
  const res = await apiFetch<{ account: UserAccountRecord }>('/api/settings', {
    method: 'PATCH',
    token,
    body: JSON.stringify(updates),
  });
  return res.account;
}

export async function listMessagesApi(
  token: string,
  conversationId: string
): Promise<MessageRecord[]> {
  const res = await apiFetch<{ messages: MessageRecord[] }>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: 'GET', token }
  );
  return res.messages;
}

export async function createConversationApi(
  token: string,
  params: { id: string; title: string; mode: ChatMode; workspaceId?: string }
): Promise<ConversationRecord> {
  const res = await apiFetch<{ conversation: ConversationRecord }>('/api/conversations', {
    method: 'POST',
    token,
    body: JSON.stringify(params),
  });
  return res.conversation;
}

export async function updateConversationApi(
  token: string,
  conversationId: string,
  updates: Partial<
    Pick<ConversationRecord, 'title' | 'workspaceId' | 'mode' | 'lastMessagePreview' | 'messageCount'>
  >
): Promise<ConversationRecord> {
  const res = await apiFetch<{ conversation: ConversationRecord }>(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(updates),
    }
  );
  return res.conversation;
}

export async function deleteConversationApi(token: string, conversationId: string): Promise<void> {
  await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function createMessageApi(
  token: string,
  params: {
    conversationId: string;
    id: string;
    role: 'user' | 'assistant';
    content: string;
    modelUsed?: string;
    workersUsed?: string[];
    citations?: CitationSource[];
    attachmentsMeta?: AttachmentMeta[];
  }
): Promise<MessageRecord> {
  const res = await apiFetch<{ message: MessageRecord }>(
    `/api/conversations/${encodeURIComponent(params.conversationId)}/messages`,
    {
      method: 'POST',
      token,
      body: JSON.stringify(params),
    }
  );
  return res.message;
}

export async function updateMessageApi(
  token: string,
  conversationId: string,
  messageId: string,
  updates: {
    content: string;
    edited?: boolean;
    modelUsed?: string;
    workersUsed?: string[];
    citations?: CitationSource[];
  }
): Promise<MessageRecord> {
  const res = await apiFetch<{ message: MessageRecord }>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(updates),
    }
  );
  return res.message;
}

export async function deleteMessagesApi(
  token: string,
  conversationId: string,
  messageIds: string[]
): Promise<void> {
  if (messageIds.length === 0) return;
  await apiFetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'DELETE',
    token,
    body: JSON.stringify({ messageIds }),
  });
}

export async function createWorkspaceApi(
  token: string,
  params: { name: string; description: string; systemContext: string }
): Promise<WorkspaceRecord> {
  const res = await apiFetch<{ workspace: WorkspaceRecord }>('/api/workspaces', {
    method: 'POST',
    token,
    body: JSON.stringify(params),
  });
  return res.workspace;
}

export async function updateWorkspaceApi(
  token: string,
  workspaceId: string,
  updates: { name: string; description: string; systemContext: string }
): Promise<WorkspaceRecord> {
  const res = await apiFetch<{ workspace: WorkspaceRecord }>(
    `/api/workspaces/${encodeURIComponent(workspaceId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(updates),
    }
  );
  return res.workspace;
}

export async function deleteWorkspaceApi(token: string, workspaceId: string): Promise<void> {
  await apiFetch(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function createMemoryApi(
  token: string,
  params: { content: string; category: MemoryCategory }
): Promise<MemoryRecord> {
  const res = await apiFetch<{ memory: MemoryRecord }>('/api/memories', {
    method: 'POST',
    token,
    body: JSON.stringify(params),
  });
  return res.memory;
}

export async function toggleMemoryApi(
  token: string,
  memoryId: string,
  enabled: boolean
): Promise<MemoryRecord> {
  const res = await apiFetch<{ memory: MemoryRecord }>(
    `/api/memories/${encodeURIComponent(memoryId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ enabled }),
    }
  );
  return res.memory;
}

export async function deleteMemoryApi(token: string, memoryId: string): Promise<void> {
  await apiFetch(`/api/memories/${encodeURIComponent(memoryId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchOwnerProfilesApi(
  token: string
): Promise<OwnerProfileDirectoryResponse> {
  return apiFetch<OwnerProfileDirectoryResponse>('/api/owner/profiles', {
    method: 'GET',
    token,
  });
}

