# Security Specification & Hardening Audit — Hope Theory Labs

## 1. Data Invariants
1. **Default Deny**: Every document path not explicitly matched is denied (`allow read, write: if false;`).
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Owner Binding & Immutability**: `ownerId` must equal `request.auth.uid` on `create` and cannot be modified on `update`.
4. **PII Isolation**: User email and WhatsApp phone live exclusively in `/users/{userId}/private/{docId}`, readable and writable only by `userId == request.auth.uid` or verified admin (`hopetheorylabs@gmail.com`).
5. **Terminal State Locking**: Once a `ProjectBrief` reaches `status == 'approved'`, non-admin users cannot mutate it further.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on `create`; `updatedAt == request.time` and `createdAt == existing().createdAt` on `update`.
7. **Strict Key & Volumetric Validation**: Every string enforces `size()` bounds matching `firebase-blueprint.json`, and every `create` / `update` uses `hasOnly()` / `affectedKeys().hasOnly()`.
8. **Query Enforcement**: Every `allow list` validates `resource.data.ownerId == request.auth.uid` (or `isAdmin()`) directly in rules without relying on client filters.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: `POST /projectBriefs/brief_1` with `auth: null`.
2. **Unverified Email Write**: `POST /projectBriefs/brief_2` with `auth.token.email_verified: false`.
3. **Identity Spoofing**: `POST /projectBriefs/brief_3` by user `uid_A` with `ownerId: "uid_B"`.
4. **Shadow Field Injection**: `POST /users/uid_A` with `{ ownerId: "uid_A", displayName: "Ali", preferredTier: "Pro", isAdmin: true, createdAt: serverTime, updatedAt: serverTime }`.
5. **ID Poisoning**: `POST /projectBriefs/` with a 200-char ID or invalid characters (`../admin`).
6. **Oversized Payload (Denial of Wallet)**: `POST /projectBriefs/brief_4` with `requirements` string of 5,000 chars (> `maxLength: 1000`).
7. **Client Timestamp Forgery**: `POST /projectBriefs/brief_5` with `createdAt` set to a past client timestamp instead of `request.time`.
8. **PII Cross-User Read**: `GET /users/uid_B/private/contact` authenticated as `uid_A`.
9. **Blanket List Scraping**: `LIST /projectBriefs` by `uid_A` without `where("ownerId", "==", "uid_A")`.
10. **Terminal State Bypass**: `UPDATE /projectBriefs/brief_approved` by `uid_A` attempting to change `estimatedBdt` after `status == 'approved'`.
11. **Owner Reassignment Update**: `UPDATE /projectBriefs/brief_6` by `uid_A` attempting to set `ownerId: "uid_B"`.
12. **Admin Email Spoof**: `GET /projectBriefs/brief_other` with `email: "hopetheorylabs@gmail.com"` and `email_verified: false`.
13. **Draft Blog Post Leak**: Unauthenticated or non-owner `GET /blogPosts/draft_1` where `status == 'draft'`.
14. **Cross-Author Blog Edit**: `UPDATE /blogPosts/post_A` by `uid_B` attempting to overwrite `content` or `ownerId`.
15. **Oversized Blog Markdown Injection**: `POST /blogPosts/post_big` with `content` > 20,000 characters or invalid `publishedDate` format.

