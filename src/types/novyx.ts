import type { FamilyCharacterId, LiveVoiceName } from '../lib/voices';

export type ChatMode = 'auto' | 'fast' | 'reasoning';
export type TalkStyle = 'serious_study' | 'daily' | 'funny';
export type ThemePreference = 'light' | 'dark' | 'system';
export type MemoryCategory = 'preference' | 'project' | 'fact' | 'style';
export type PlanTier = 'free' | 'essential' | 'advanced' | 'elite';
export type BillingCycle = 'monthly' | 'annual';

export type { FamilyCharacterId, LiveVoiceName };

export interface CitationSource {
  title: string;
  uri: string;
}

export interface AttachmentMeta {
  name: string;
  mimeType: string;
  sizeBytes: number;
  thumbnailDataUrl?: string;
}

export interface AttachmentPayload extends AttachmentMeta {
  id: string;
  dataBase64?: string;
  textContent?: string;
  previewUrl?: string;
}

export interface ActionProposal {
  id: string;
  type: 'save_memory' | 'export_report';
  title: string;
  description: string;
  payloadText: string;
  status?: 'pending' | 'approved' | 'dismissed';
}

export interface WorkerTrace {
  workerId: string;
  name: string;
  subtask?: string;
  status: 'running' | 'completed' | 'failed';
  durationMs?: number;
}

export interface RoutingTrace {
  complexity: 'fast' | 'reasoning';
  requiresWorkers: boolean;
  parallel: boolean;
  rationale: string;
  workers: WorkerTrace[];
}

export interface MessageRecord {
  id: string;
  ownerId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  workersUsed?: string[];
  citations?: CitationSource[];
  attachmentsMeta?: AttachmentMeta[];
  edited?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  // Client-only transient stream fields
  isStreaming?: boolean;
  routingTrace?: RoutingTrace;
  actionProposal?: ActionProposal;
  errorMessage?: string;
}

export interface ConversationRecord {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  mode: ChatMode;
  lastMessagePreview: string;
  messageCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface WorkspaceRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  systemContext: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MemoryRecord {
  id: string;
  ownerId: string;
  content: string;
  category: MemoryCategory;
  enabled: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserAccountRecord {
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  profileCompleted: boolean;
  photoURL: string;
  themePreference: ThemePreference;
  defaultMode: ChatMode;
  memoryEnabled: boolean;
  webSearchDefault: boolean;
  preferredLanguage: string;
  autoSpeak: boolean;
  talkStyle: TalkStyle;
  familyCharacter: FamilyCharacterId;
  liveVoice: LiveVoiceName;
  planTier: PlanTier;
  billingCycle: BillingCycle;
  totalRequests: number;
  totalTokens: number;
}

export interface UsageStats {
  minuteLimit: number;
  minuteUsed: number;
  dailyLimit: number;
  dailyRequests: number;
  dailyTokens: number;
  dayKey: string;
}

export interface ProfileSubmissionSummary {
  id: string;
  eventType: 'login' | 'profile_update';
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  preferredLanguage: string;
  targetEmail: string;
  emailDelivered: boolean;
  deliveryMethod: 'smtp' | 'resend' | 'stored_pending_mail_config';
  createdAtMs: number;
}

export interface OwnerProfileDirectoryResponse {
  ownerEmail: string;
  mailConfigured: boolean;
  profiles: Array<{
    uid: string;
    displayName: string;
    email: string;
    profileBio: string;
    preferredLanguage: string;
    totalRequests: number;
    createdAtMs: number;
    updatedAtMs: number;
  }>;
  submissions: ProfileSubmissionSummary[];
}

