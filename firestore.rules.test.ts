/**
 * Payload-First Security Rule Verification Suite for Harnex9 AI
 * Validates the Dirty Dozen adversarial payloads against schema & authorization invariants.
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  path: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actorUid: string;
  phoneVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-Tenant Conversation Create',
    path: '/users/userA/conversations/conv1',
    operation: 'create',
    actorUid: 'userB',
    phoneVerified: true,
    payload: { id: 'conv1', ownerId: 'userA', title: 'Hijack', mode: 'auto', messageCount: 0 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) requires request.auth.uid == userId',
  },
  {
    id: 'DD-02',
    name: 'Owner Spoofing',
    path: '/users/userA/conversations/conv1',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { id: 'conv1', ownerId: 'userB', title: 'Spoof', mode: 'auto', messageCount: 0 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidConversation enforces data.ownerId == userId',
  },
  {
    id: 'DD-03',
    name: 'Unverified Phone Write',
    path: '/users/userA',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: false,
    payload: { uid: 'userA', themePreference: 'dark', defaultMode: 'auto', memoryEnabled: true, profileCompleted: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isPhoneVerified() requires request.auth.token.phone_number to be a valid E.164 phone string',
  },
  {
    id: 'DD-04',
    name: 'Shadow Field Injection',
    path: '/users/userA',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { uid: 'userA', themePreference: 'dark', defaultMode: 'auto', memoryEnabled: true, profileCompleted: true, isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidUserAccount data.keys().hasOnly(...) rejects undeclared keys',
  },
  {
    id: 'DD-05',
    name: 'Ghost Field Update',
    path: '/users/userA/conversations/conv1',
    operation: 'update',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { title: 'Updated', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'affectedKeys().hasOnly(...) and isValidConversation block ghost fields',
  },
  {
    id: 'DD-06',
    name: 'Client Timestamp Forgery',
    path: '/users/userA/memories/mem1',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { id: 'mem1', ownerId: 'userA', content: 'Test', category: 'fact', enabled: true, createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 'DD-07',
    name: 'Immutable Field Mutation',
    path: '/users/userA/conversations/conv1/messages/msg1',
    operation: 'update',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { conversationId: 'conv2', content: 'Tampered' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().conversationId == existing().conversationId',
  },
  {
    id: 'DD-08',
    name: 'ID Poisoning',
    path: '/users/userA/workspaces/../../../etc/passwd',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { id: '../../../etc/passwd', ownerId: 'userA', name: 'Bad' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(workspaceId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 'DD-09',
    name: 'Oversized Content Exhaustion',
    path: '/users/userA/memories/mem1',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { id: 'mem1', ownerId: 'userA', content: 'x'.repeat(5000), category: 'fact', enabled: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidMemoryItem enforces data.content.size() <= 1000',
  },
  {
    id: 'DD-10',
    name: 'Orphaned Message Write',
    path: '/users/userA/conversations/nonexistent/messages/msg1',
    operation: 'create',
    actorUid: 'userA',
    phoneVerified: true,
    payload: { id: 'msg1', ownerId: 'userA', conversationId: 'nonexistent', role: 'user', content: 'Hi' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'Master Gate get(/users/userA/conversations/nonexistent).data.ownerId == userId',
  },
  {
    id: 'DD-11',
    name: 'PII Cross-Read',
    path: '/users/userA/private/profile',
    operation: 'get',
    actorUid: 'userB',
    phoneVerified: true,
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) restricts private PII subcollection strictly to owner',
  },
  {
    id: 'DD-12',
    name: 'Blanket List Query',
    path: '/users/userA/conversations',
    operation: 'list',
    actorUid: 'userB',
    phoneVerified: true,
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'allow list requires isOwner(userId) && resource.data.ownerId == request.auth.uid',
  },
];
