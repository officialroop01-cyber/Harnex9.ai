# Harnex9 AI Security Specification

## 1. Data Invariants
1. **User Isolation**: Every workspace, memory item, conversation, and message is scoped strictly under `/users/{userId}/...` where `request.auth.uid == userId` and `request.auth.token.phone_number` is present and verified.
2. **PII Isolation**: User mobile numbers (`phoneNumber`) are isolated in `/users/{userId}/private/profile` and excluded from `/users/{userId}` preferences.
3. **Master Gate Integrity**: Messages in `/users/{userId}/conversations/{conversationId}/messages/{messageId}` require the parent conversation document to exist and belong to `userId`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `id`, `conversationId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Payloads**: All strings and arrays have strict upper bounds (`content <= 120000`, `workersUsed <= 8`, `citations <= 20`, `attachmentsMeta <= 10`) and IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Conversation Create**: Authenticated user `userB` attempts to create `/users/userA/conversations/conv1` with `ownerId: "userA"`. -> `PERMISSION_DENIED`
2. **Owner Spoofing**: Authenticated user `userA` attempts to create `/users/userA/conversations/conv1` with `ownerId: "userB"`. -> `PERMISSION_DENIED`
3. **Unverified Phone Write**: Authenticated token without a verified `phone_number` attempts to write to `/users/userA`. -> `PERMISSION_DENIED`
4. **Shadow Field Injection**: User `userA` creates `/users/userA` with an extra undeclared field `isAdmin: true`. -> `PERMISSION_DENIED`
5. **Ghost Field Update**: User `userA` updates `/users/userA/conversations/conv1` injecting `role: "admin"`. -> `PERMISSION_DENIED`
6. **Client Timestamp Forgery**: User `userA` creates a memory item with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> `PERMISSION_DENIED`
7. **Immutable Field Mutation**: User `userA` updates a message trying to change `ownerId` or `conversationId` or `createdAt`. -> `PERMISSION_DENIED`
8. **ID Poisoning**: User `userA` tries to create a workspace with document ID `../../../etc/passwd` or 500-char string. -> `PERMISSION_DENIED`
9. **Oversized Content Exhaustion**: User `userA` attempts to write a `memory` with 5,000 characters (limit 1,000) or `workersUsed` with 25 items (limit 8). -> `PERMISSION_DENIED`
10. **Orphaned Message Write**: User `userA` writes a message under a non-existent `conversationId`. -> `PERMISSION_DENIED`
11. **PII Cross-Read**: User `userB` attempts `get` on `/users/userA/private/profile`. -> `PERMISSION_DENIED`
12. **Blanket List Query**: User `userB` attempts `list` on `/users/userA/conversations`. -> `PERMISSION_DENIED`
