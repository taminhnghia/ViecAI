# ViecAI — Security Specification & Payload-First TDD

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` documents contain personal phone/email/salary expectations and may ONLY be read or modified by `request.auth.uid == userId` or a verified Admin.
2. **No Privilege Escalation**: Users registering in `/users/{userId}` may only choose `role` in `['candidate', 'employer']`; they can never self-assign `role == 'admin'` or mutate `role`/`plan` on update.
3. **RBAC Trust Root**: Admin authority is strictly checked via `request.auth.token.email_verified == true` against bootstrapped Super Admin email or `/admins/{uid}` existence.
4. **Master Gate on Chat Subcollections**: Access to `/chatThreads/{threadId}/messages/{messageId}` requires reading the parent thread to confirm the requester is `candidateId`, `employerId`, or Admin.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`; `createdAt` is immutable on updates.
6. **Terminal State Locking**: Once an `Application` reaches `offered` or `rejected`, or a `Payment` reaches `refunded`, non-admin users cannot mutate its state.
7. **Secure List Enforcement**: Public list queries on `/jobs` and `/companies` require `status == 'active'` and `verified == true` respectively. Private collections enforce `resource.data.<ownerField> == request.auth.uid`.
8. **Volumetric & Key Guarding**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), every string enforces `.size()`, every array enforces `.size() <= MAX`, and `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` blocks shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Registration**: `CREATE /users/{uid}` with `{ role: "admin", ... }` -> DENIED.
2. **Role Escalation Update**: `UPDATE /users/{uid}` changing `role` from `"candidate"` to `"admin"` -> DENIED.
3. **Shadow Field Injection**: `CREATE /jobs/{id}` with extra field `{ isOfficialVerifiedOverride: true }` -> DENIED.
4. **PII Cross-User Read**: `GET /users/{otherUid}` by another signed-in user -> DENIED.
5. **Blanket User Scrape**: `LIST /users` by non-admin -> DENIED.
6. **Employer Identity Spoofing**: `CREATE /jobs/{id}` with `employerId: "victimUid"` != `request.auth.uid` -> DENIED.
7. **Forged Timestamp**: `CREATE /cvs/{id}` with client timestamp `createdAt: "2020-01-01"` != `request.time` -> DENIED.
8. **Chat Eavesdropping**: `LIST /chatThreads/{threadId}/messages` by a 3rd-party user not in `candidateId`/`employerId` -> DENIED.
9. **Terminal Application Reopen**: `UPDATE /applications/{id}` by employer changing status from `"rejected"` back to `"interview"` -> DENIED (only Admin override allowed).
10. **ID Poisoning**: `CREATE /cvs/../../evil*id!payload` -> DENIED by `isValidId()`.
11. **Oversized Array / String DoW**: `CREATE /cvs/{id}` with `skills` array of 500 items or 100KB summary -> DENIED.
12. **Unverified Admin Email Spoof**: Request with admin email string where `email_verified == false` -> DENIED.
