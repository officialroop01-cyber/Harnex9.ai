import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AttachmentMeta,
  BillingCycle,
  ChatMode,
  CitationSource,
  ConversationRecord,
  FamilyCharacterId,
  LiveVoiceName,
  MemoryCategory,
  MemoryRecord,
  MessageRecord,
  PlanTier,
  TalkStyle,
  ThemePreference,
  UserAccountRecord,
  WorkspaceRecord,
} from '../types/novyx';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserDocuments(user: User): Promise<UserAccountRecord> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const privatePath = `users/${user.uid}/private/profile`;
  const privateRef = doc(db, 'users', user.uid, 'private', 'profile');

  try {
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || 'NOVYX User').slice(0, 120);
    const photoURL = (user.photoURL || '').slice(0, 1000);

    if (!snap.exists()) {
      const accountPayload = {
        uid: user.uid,
        displayName,
        photoURL,
        themePreference: 'system' as ThemePreference,
        defaultMode: 'auto' as ChatMode,
        memoryEnabled: true,
        webSearchDefault: false,
        preferredLanguage: 'auto',
        autoSpeak: false,
        talkStyle: 'daily' as TalkStyle,
        familyCharacter: 'none' as FamilyCharacterId,
        liveVoice: 'Zephyr' as LiveVoiceName,
        planTier: 'free' as PlanTier,
        billingCycle: 'monthly' as BillingCycle,
        totalRequests: 0,
        totalTokens: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, accountPayload);

      if (user.email) {
        await setDoc(privateRef, {
          uid: user.uid,
          email: user.email.slice(0, 320),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      return {
        uid: user.uid,
        displayName,
        photoURL,
        themePreference: 'system',
        defaultMode: 'auto',
        memoryEnabled: true,
        webSearchDefault: false,
        preferredLanguage: 'auto',
        autoSpeak: false,
        talkStyle: 'daily',
        familyCharacter: 'none',
        liveVoice: 'Zephyr',
        planTier: 'free',
        billingCycle: 'monthly',
        totalRequests: 0,
        totalTokens: 0,
      };
    }

    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists() && user.email) {
      try {
        await setDoc(privateRef, {
          uid: user.uid,
          email: user.email.slice(0, 320),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, privatePath);
      }
    }

    const data = snap.data();
    const validCharacters = [
      'none',
      'mama',
      'mami',
      'papa',
      'mumma',
      'nana',
      'nani',
      'dada',
      'dadi',
      'big_brother',
      'big_sister',
    ];
    const validVoices = ['Zephyr', 'Kore', 'Aoede', 'Leda', 'Puck', 'Charon', 'Fenrir', 'Orus'];
    const validPlans = ['free', 'essential', 'advanced', 'elite'];

    return {
      uid: user.uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : displayName,
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : photoURL,
      themePreference:
        data.themePreference === 'light' || data.themePreference === 'dark' || data.themePreference === 'system'
          ? data.themePreference
          : 'system',
      defaultMode:
        data.defaultMode === 'fast' || data.defaultMode === 'reasoning' || data.defaultMode === 'auto'
          ? data.defaultMode
          : 'auto',
      memoryEnabled: typeof data.memoryEnabled === 'boolean' ? data.memoryEnabled : true,
      webSearchDefault: typeof data.webSearchDefault === 'boolean' ? data.webSearchDefault : false,
      preferredLanguage:
        typeof data.preferredLanguage === 'string' && data.preferredLanguage.trim()
          ? data.preferredLanguage.trim().slice(0, 64)
          : 'auto',
      autoSpeak: typeof data.autoSpeak === 'boolean' ? data.autoSpeak : false,
      talkStyle:
        data.talkStyle === 'serious_study' || data.talkStyle === 'funny' || data.talkStyle === 'daily'
          ? data.talkStyle
          : 'daily',
      familyCharacter: (
        typeof data.familyCharacter === 'string' && validCharacters.includes(data.familyCharacter)
          ? data.familyCharacter
          : 'none'
      ) as FamilyCharacterId,
      liveVoice: (
        typeof data.liveVoice === 'string' && validVoices.includes(data.liveVoice)
          ? data.liveVoice
          : 'Zephyr'
      ) as LiveVoiceName,
      planTier: (
        typeof data.planTier === 'string' && validPlans.includes(data.planTier)
          ? data.planTier
          : 'free'
      ) as PlanTier,
      billingCycle: data.billingCycle === 'annual' ? 'annual' : 'monthly',
      totalRequests: typeof data.totalRequests === 'number' ? data.totalRequests : 0,
      totalTokens: typeof data.totalTokens === 'number' ? data.totalTokens : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserAccountSettings(
  uid: string,
  updates: Partial<
    Pick<
      UserAccountRecord,
      | 'displayName'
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
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) clean.displayName = updates.displayName.slice(0, 120);
    if (updates.themePreference !== undefined) clean.themePreference = updates.themePreference;
    if (updates.defaultMode !== undefined) clean.defaultMode = updates.defaultMode;
    if (updates.memoryEnabled !== undefined) clean.memoryEnabled = updates.memoryEnabled;
    if (updates.webSearchDefault !== undefined) clean.webSearchDefault = updates.webSearchDefault;
    if (updates.preferredLanguage !== undefined) {
      clean.preferredLanguage = updates.preferredLanguage.trim().slice(0, 64) || 'auto';
    }
    if (updates.autoSpeak !== undefined) clean.autoSpeak = updates.autoSpeak;
    if (updates.talkStyle !== undefined) clean.talkStyle = updates.talkStyle;
    if (updates.familyCharacter !== undefined) clean.familyCharacter = updates.familyCharacter;
    if (updates.liveVoice !== undefined) clean.liveVoice = updates.liveVoice;
    if (updates.planTier !== undefined) clean.planTier = updates.planTier;
    if (updates.billingCycle !== undefined) clean.billingCycle = updates.billingCycle;
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementUserUsage(uid: string, tokens: number): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      totalRequests: increment(1),
      totalTokens: increment(Math.max(0, Math.round(tokens))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Conversations ---

export async function createConversationDoc(params: {
  uid: string;
  id: string;
  title: string;
  mode: ChatMode;
  workspaceId?: string;
}): Promise<void> {
  const path = `users/${params.uid}/conversations/${params.id}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'conversations', params.id), {
      id: params.id,
      ownerId: params.uid,
      workspaceId: (params.workspaceId || 'general').slice(0, 128),
      title: params.title.trim().slice(0, 160) || 'New Conversation',
      mode: params.mode,
      lastMessagePreview: '',
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateConversationDoc(
  uid: string,
  conversationId: string,
  updates: Partial<Pick<ConversationRecord, 'title' | 'workspaceId' | 'mode' | 'lastMessagePreview' | 'messageCount'>>
): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) clean.title = updates.title.trim().slice(0, 160) || 'New Conversation';
    if (updates.workspaceId !== undefined) clean.workspaceId = updates.workspaceId.slice(0, 128);
    if (updates.mode !== undefined) clean.mode = updates.mode;
    if (updates.lastMessagePreview !== undefined) clean.lastMessagePreview = updates.lastMessagePreview.slice(0, 300);
    if (updates.messageCount !== undefined) clean.messageCount = Math.max(0, Math.round(updates.messageCount));
    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConversationCascade(uid: string, conversationId: string): Promise<void> {
  const convPath = `users/${uid}/conversations/${conversationId}`;
  try {
    const messagesRef = collection(db, 'users', uid, 'conversations', conversationId, 'messages');
    const q = query(messagesRef, where('ownerId', '==', uid), where('conversationId', '==', conversationId));
    const snap = await getDocs(q);

    // Delete messages in batches of 400 before deleting the parent conversation (Master Gate requirement)
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const d of docs.slice(i, i + 400)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }

    await deleteDoc(doc(db, 'users', uid, 'conversations', conversationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, convPath);
  }
}

// --- Messages ---

export async function createMessageDoc(params: {
  uid: string;
  conversationId: string;
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  workersUsed?: string[];
  citations?: CitationSource[];
  attachmentsMeta?: AttachmentMeta[];
}): Promise<void> {
  const path = `users/${params.uid}/conversations/${params.conversationId}/messages/${params.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: params.id,
      ownerId: params.uid,
      conversationId: params.conversationId,
      role: params.role,
      content: params.content.slice(0, 120_000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (params.modelUsed) payload.modelUsed = params.modelUsed.slice(0, 80);
    if (params.workersUsed && params.workersUsed.length > 0) {
      payload.workersUsed = params.workersUsed.slice(0, 8).map((w) => w.slice(0, 60));
    }
    if (params.citations && params.citations.length > 0) {
      payload.citations = params.citations.slice(0, 20).map((c) => ({
        title: c.title.slice(0, 200),
        uri: c.uri.slice(0, 1000),
      }));
    }
    if (params.attachmentsMeta && params.attachmentsMeta.length > 0) {
      payload.attachmentsMeta = params.attachmentsMeta.slice(0, 10).map((a) => ({
        name: a.name.slice(0, 200),
        mimeType: a.mimeType.slice(0, 120),
        sizeBytes: a.sizeBytes,
        ...(a.thumbnailDataUrl && a.thumbnailDataUrl.length <= 45_000
          ? { thumbnailDataUrl: a.thumbnailDataUrl }
          : {}),
      }));
    }

    await setDoc(
      doc(db, 'users', params.uid, 'conversations', params.conversationId, 'messages', params.id),
      payload
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserMessageDoc(
  uid: string,
  conversationId: string,
  messageId: string,
  content: string
): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId, 'messages', messageId), {
      content: content.slice(0, 120_000),
      edited: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAssistantMessageDoc(
  uid: string,
  conversationId: string,
  messageId: string,
  params: {
    content: string;
    modelUsed?: string;
    workersUsed?: string[];
    citations?: CitationSource[];
  }
): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}/messages/${messageId}`;
  try {
    const clean: Record<string, unknown> = {
      content: params.content.slice(0, 120_000),
      updatedAt: serverTimestamp(),
    };
    if (params.modelUsed) clean.modelUsed = params.modelUsed.slice(0, 80);
    if (params.workersUsed) clean.workersUsed = params.workersUsed.slice(0, 8);
    if (params.citations) clean.citations = params.citations.slice(0, 20);
    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId, 'messages', messageId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessagesAfter(
  uid: string,
  conversationId: string,
  messageIdsToDelete: string[]
): Promise<void> {
  if (messageIdsToDelete.length === 0) return;
  const path = `users/${uid}/conversations/${conversationId}/messages`;
  try {
    const batch = writeBatch(db);
    for (const mid of messageIdsToDelete) {
      batch.delete(doc(db, 'users', uid, 'conversations', conversationId, 'messages', mid));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Workspaces ---

export async function createWorkspaceDoc(params: {
  uid: string;
  name: string;
  description: string;
  systemContext: string;
}): Promise<WorkspaceRecord> {
  const id = makeSafeId('ws');
  const path = `users/${params.uid}/workspaces/${id}`;
  try {
    const now = Date.now();
    await setDoc(doc(db, 'users', params.uid, 'workspaces', id), {
      id,
      ownerId: params.uid,
      name: params.name.trim().slice(0, 80),
      description: params.description.trim().slice(0, 300),
      systemContext: params.systemContext.trim().slice(0, 4000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      ownerId: params.uid,
      name: params.name.trim().slice(0, 80),
      description: params.description.trim().slice(0, 300),
      systemContext: params.systemContext.trim().slice(0, 4000),
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkspaceDoc(
  uid: string,
  workspaceId: string,
  updates: { name: string; description: string; systemContext: string }
): Promise<void> {
  const path = `users/${uid}/workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workspaces', workspaceId), {
      name: updates.name.trim().slice(0, 80),
      description: updates.description.trim().slice(0, 300),
      systemContext: updates.systemContext.trim().slice(0, 4000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkspaceDoc(uid: string, workspaceId: string): Promise<void> {
  const path = `users/${uid}/workspaces/${workspaceId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workspaces', workspaceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Memories ---

export async function createMemoryDoc(params: {
  uid: string;
  content: string;
  category: MemoryCategory;
}): Promise<MemoryRecord> {
  const id = makeSafeId('mem');
  const path = `users/${params.uid}/memories/${id}`;
  try {
    const now = Date.now();
    await setDoc(doc(db, 'users', params.uid, 'memories', id), {
      id,
      ownerId: params.uid,
      content: params.content.trim().slice(0, 1000),
      category: params.category,
      enabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      ownerId: params.uid,
      content: params.content.trim().slice(0, 1000),
      category: params.category,
      enabled: true,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleMemoryDoc(uid: string, memoryId: string, enabled: boolean): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'memories', memoryId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemoryDoc(uid: string, memoryId: string): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'memories', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildConversationsQuery(uid: string) {
  return query(
    collection(db, 'users', uid, 'conversations'),
    where('ownerId', '==', uid),
    orderBy('updatedAt', 'desc')
  );
}

export function buildMessagesQuery(uid: string, conversationId: string) {
  return query(
    collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
    where('ownerId', '==', uid),
    where('conversationId', '==', conversationId),
    orderBy('createdAt', 'asc')
  );
}

export function buildWorkspacesQuery(uid: string) {
  return query(
    collection(db, 'users', uid, 'workspaces'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc')
  );
}

export function buildMemoriesQuery(uid: string) {
  return query(
    collection(db, 'users', uid, 'memories'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc')
  );
}

export function mapMessageDoc(id: string, data: Record<string, unknown>): MessageRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    conversationId: String(data.conversationId ?? ''),
    role: data.role === 'assistant' ? 'assistant' : 'user',
    content: String(data.content ?? ''),
    modelUsed: typeof data.modelUsed === 'string' ? data.modelUsed : undefined,
    workersUsed: Array.isArray(data.workersUsed) ? data.workersUsed.map(String) : undefined,
    citations: Array.isArray(data.citations) ? (data.citations as CitationSource[]) : undefined,
    attachmentsMeta: Array.isArray(data.attachmentsMeta) ? (data.attachmentsMeta as AttachmentMeta[]) : undefined,
    edited: data.edited === true,
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}
