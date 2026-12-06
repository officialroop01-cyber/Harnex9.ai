import type {
  ActionProposal,
  AttachmentPayload,
  ChatMode,
  CitationSource,
  FamilyCharacterId,
  RoutingTrace,
  TalkStyle,
} from '../types/novyx';

export interface StreamChatParams {
  idToken: string;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  mode: ChatMode;
  webSearch: boolean;
  language?: string;
  talkStyle?: TalkStyle;
  familyCharacter?: FamilyCharacterId;
  memories: string[];
  workspaceContext?: string;
  attachments: AttachmentPayload[];
  signal: AbortSignal;
  onRouting: (trace: RoutingTrace) => void;
  onWorkerStatus: (update: {
    workerId: string;
    name: string;
    status: 'running' | 'completed' | 'failed';
    durationMs?: number;
  }) => void;
  onDelta: (text: string) => void;
  onCitations: (sources: CitationSource[]) => void;
  onActionProposal: (proposal: ActionProposal) => void;
  onUsage: (usage: {
    modelUsed: string;
    workersUsed: string[];
    totalTokens: number;
    latencyMs: number;
  }) => void;
  onError: (err: { message: string; code?: string; retryable?: boolean }) => void;
  onDone: () => void;
}

export async function streamNovyxChat(params: StreamChatParams): Promise<void> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      mode: params.mode,
      webSearch: params.webSearch,
      language: params.language,
      talkStyle: params.talkStyle,
      familyCharacter: params.familyCharacter,
      memories: params.memories,
      workspaceContext: params.workspaceContext,
      attachments: params.attachments.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        dataBase64: a.dataBase64,
        textContent: a.textContent,
      })),
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    let errorMsg = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) errorMsg = errBody.error;
    } catch {
      // ignore json parse failure
    }
    params.onError({ message: errorMsg, retryable: response.status === 429 || response.status >= 500 });
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    params.onError({ message: 'Streaming response body unavailable.', retryable: true });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() ?? '';

      for (const block of chunks) {
        const lines = block.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice('event:'.length).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice('data:'.length).trim());
          }
        }

        if (dataLines.length === 0) continue;
        const rawData = dataLines.join('\n');

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          continue;
        }

        switch (eventName) {
          case 'routing':
            params.onRouting(parsed as unknown as RoutingTrace);
            break;
          case 'worker_status':
            params.onWorkerStatus(
              parsed as unknown as {
                workerId: string;
                name: string;
                status: 'running' | 'completed' | 'failed';
                durationMs?: number;
              }
            );
            break;
          case 'delta':
            if (typeof parsed.text === 'string') {
              params.onDelta(parsed.text);
            }
            break;
          case 'citations':
            if (Array.isArray(parsed.sources)) {
              params.onCitations(parsed.sources as CitationSource[]);
            }
            break;
          case 'action_proposal':
            params.onActionProposal(parsed as unknown as ActionProposal);
            break;
          case 'usage':
            params.onUsage(
              parsed as unknown as {
                modelUsed: string;
                workersUsed: string[];
                totalTokens: number;
                latencyMs: number;
              }
            );
            break;
          case 'error':
            params.onError({
              message: typeof parsed.message === 'string' ? parsed.message : 'Stream error occurred',
              code: typeof parsed.code === 'string' ? parsed.code : undefined,
              retryable: parsed.retryable === true,
            });
            break;
          case 'done':
            params.onDone();
            break;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
